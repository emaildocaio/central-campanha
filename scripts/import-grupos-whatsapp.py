#!/usr/bin/env python3
"""
Importa os membros dos grupos de WhatsApp (export CSV dentro do zip) para a
tabela public.contatos_whatsapp do projeto Supabase "Devolver".

- Lê os CSVs direto de dentro do .zip (não precisa extrair).
- Agrega por telefone (E.164): um contato = 1 linha, com todos os grupos.
- Faz UPSERT via a função import_contatos_bulk (une arrays; NÃO sobrescreve
  quem já veio do colégio).
- consentimento = false (decisão de base legal é do comitê).

COMO RODAR (a chave fica só no seu ambiente, nunca no chat/git):

  export SUPABASE_DEVOLVER_SERVICE_KEY="<service_role key do projeto Devolver>"
  python3 scripts/import-grupos-whatsapp.py "drive-download-20260731T150623Z-1-001.zip"

A service_role key está em: Supabase > projeto Devolver > Project Settings >
API Keys > service_role (secret). NÃO use a anon key (o RLS bloqueia).
"""
import sys, os, re, csv, io, json, zipfile, urllib.request, urllib.error

SUPABASE_URL = "https://puihfdsshfpianxbjneg.supabase.co"
ORIGEM       = "import_grupos_whatsapp_2026-07"
BATCH        = 500

DDD_UF = {
 '11':'SP','12':'SP','13':'SP','14':'SP','15':'SP','16':'SP','17':'SP','18':'SP','19':'SP',
 '21':'RJ','22':'RJ','24':'RJ','27':'ES','28':'ES',
 '31':'MG','32':'MG','33':'MG','34':'MG','35':'MG','37':'MG','38':'MG',
 '41':'PR','42':'PR','43':'PR','44':'PR','45':'PR','46':'PR',
 '47':'SC','48':'SC','49':'SC','51':'RS','53':'RS','54':'RS','55':'RS',
 '61':'DF','62':'GO','64':'GO','63':'TO','65':'MT','66':'MT','67':'MS',
 '68':'AC','69':'RO','71':'BA','73':'BA','74':'BA','75':'BA','77':'BA',
 '79':'SE','81':'PE','87':'PE','82':'AL','83':'PB','84':'RN','85':'CE','88':'CE',
 '86':'PI','89':'PI','91':'PA','93':'PA','94':'PA','92':'AM','97':'AM',
 '95':'RR','96':'AP','98':'MA','99':'MA',
}

def clean_group_name(fname):
    base = os.path.basename(fname)
    base = re.sub(r'\s*CSV Results.*$', '', base, flags=re.I)
    base = re.sub(r'\s*\(\d+\)\s*$', '', base)  # remove sufixo (2), (3)
    return base.strip()

def to_bool(v):
    return str(v).strip().lower() == 'true'

def main():
    if len(sys.argv) < 2:
        sys.exit("uso: python3 scripts/import-grupos-whatsapp.py <arquivo.zip>")
    zip_path = sys.argv[1]
    key = os.environ.get("SUPABASE_DEVOLVER_SERVICE_KEY") or os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
    if not key:
        sys.exit("Defina SUPABASE_DEVOLVER_SERVICE_KEY com a service_role key do projeto Devolver.")

    z = zipfile.ZipFile(zip_path)
    csvs = [n for n in z.namelist() if n.lower().endswith('.csv')]
    print(f"{len(csvs)} CSVs no zip")

    agg = {}  # telefone_e164 -> dict acumulado
    for n in csvs:
        grupo = clean_group_name(n)
        raw = z.read(n)
        try: txt = raw.decode('utf-8')
        except UnicodeDecodeError: txt = raw.decode('latin-1')
        for row in csv.DictReader(io.StringIO(txt)):
            ph = re.sub(r'\D', '', (row.get('phone_number') or ''))
            if not ph:
                continue
            cc = (row.get('country_code') or '').strip() or '55'
            c = agg.get(ph)
            if not c:
                ddd = int(ph[2:4]) if ph.startswith('55') and len(ph) >= 4 and ph[2:4].isdigit() else None
                uf  = DDD_UF.get(ph[2:4]) if ph.startswith('55') else None
                # celular BR valido: 55 + DDD + 9 + 8 digitos
                valido = bool(ph.startswith('55') and len(ph) == 13 and ph[4] == '9') or (not ph.startswith('55') and len(ph) >= 10)
                c = agg[ph] = dict(
                    telefone_e164=ph, telefone_raw=row.get('phone_number') or ph,
                    formatted=row.get('formatted_phone') or None,
                    ddi=cc, ddd=ddd, uf=uf, valido=valido,
                    saved=set(), public=set(), grupos=set(), admin_em=set(),
                    is_admin=False, is_business=False, is_my_contact=False, wlabels=set(),
                )
            sn = (row.get('saved_name') or '').strip()
            pn = (row.get('public_name') or '').strip()
            if sn: c['saved'].add(sn)
            if pn: c['public'].add(pn)
            c['grupos'].add(grupo)
            if to_bool(row.get('is_admin')): c['admin_em'].add(grupo); c['is_admin'] = True
            if to_bool(row.get('is_business')): c['is_business'] = True
            if to_bool(row.get('is_my_contact')): c['is_my_contact'] = True
            try:
                for lb in json.loads(row.get('labels') or '[]'):
                    if str(lb).strip(): c['wlabels'].add(str(lb).strip())
            except Exception:
                pass

    print(f"{len(agg)} telefones unicos (dedup entre grupos)")

    rows = []
    for ph, c in agg.items():
        nome = (sorted(c['saved'])[0] if c['saved'] else (sorted(c['public'])[0] if c['public'] else None))
        labels = ['grupo'] + sorted(c['wlabels'])
        rows.append(dict(
            telefone_e164=ph, telefone_raw=c['telefone_raw'], formatted=c['formatted'],
            nome=nome, saved_names=sorted(c['saved']), public_names=sorted(c['public']),
            ddi=c['ddi'], ddd=c['ddd'], uf=c['uf'], valido=c['valido'],
            grupos=sorted(c['grupos']), admin_em=sorted(c['admin_em']),
            is_admin=c['is_admin'], is_business=c['is_business'], is_my_contact=c['is_my_contact'],
            labels=labels, origem=ORIGEM,
        ))

    url = f"{SUPABASE_URL}/rest/v1/rpc/import_contatos_bulk"
    headers = {
        "apikey": key, "Authorization": f"Bearer {key}",
        "Content-Type": "application/json",
    }
    enviados = 0
    for i in range(0, len(rows), BATCH):
        chunk = rows[i:i+BATCH]
        body = json.dumps({"rows": chunk}, ensure_ascii=False).encode('utf-8')
        req = urllib.request.Request(url, data=body, headers=headers, method='POST')
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                r.read()
            enviados += len(chunk)
            print(f"  lote {i//BATCH+1}: +{len(chunk)}  (total enviado: {enviados}/{len(rows)})")
        except urllib.error.HTTPError as e:
            print("ERRO HTTP", e.code, e.read().decode('utf-8', 'ignore')[:500])
            sys.exit(1)
    print(f"OK. {enviados} contatos enviados para contatos_whatsapp (upsert idempotente).")

if __name__ == '__main__':
    main()
