// Classifica o status de cada PL a partir do texto da tramitação cacheado.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const cache = JSON.parse(readFileSync(here('./tramitacoes.json'), 'utf8'));

// Divide a tramitação em eventos: cada evento termina numa data MM/DD/YYYY.
function parseEventos(tram) {
  const eventos = [];
  const re = /([\s\S]*?)(\d{1,2}\/\d{1,2}\/\d{4})/g;
  let m;
  while ((m = re.exec(tram))) {
    const texto = m[1].replace(/\s+/g, ' ').trim();
    if (texto) eventos.push({ texto, data: m[2] });
  }
  return eventos;
}

const TIPOS_REAIS = /^(Distribui|Redistribui|Parecer|Despacho|Arquivo|Vota|Discuss|Requerimento|Objeto|Reda|Vencido|Ofício|Tramitação de|Veto|Aprova|Rejei|Emenda|Comunicar)/i;

function classificar(tram) {
  const full = tram || '';
  const eventos = parseEventos(full);
  const reais = eventos.filter(e => TIPOS_REAIS.test(e.texto));
  const semEventos = reais.length === 0;
  const ultimo = reais.length ? reais[reais.length - 1] : (eventos[eventos.length - 1] || { texto: '', data: '' });
  const u = ultimo.texto;
  const ultimoResumo = semEventos ? 'Apresentado; aguardando distribuição em comissões' : u.slice(0, 130);
  const ultimaData = ultimo.data;

  const temRFLei = /Resultado Final[^\n]*?Lei\s*(?:n[ºo°.]*\s*)?(\d[\d.]*\s*\/\s*\d{4})/i;
  const rf = full.match(temRFLei);
  const temSancao = /Comunicar Sanção/i.test(full);
  const vetoMantido = /Mantido o Veto/i.test(full);

  // 1) Virou lei — Resultado Final => Lei, OU sanção comunicada (mesmo sem nº de lei no registro)
  if (rf) return { status: 'Virou lei', lei: 'Lei ' + rf[1].replace(/\s/g, ''), ultimoResumo, ultimaData };
  if (temSancao) return { status: 'Virou lei', lei: '', ultimoResumo, ultimaData };

  // 2) Vetado (veto total mantido, projeto morto sem virar lei)
  if (vetoMantido) return { status: 'Vetado', lei: '', ultimoResumo: 'Veto total mantido pela Alerj; arquivado', ultimaData };

  // 3) Retirado definitivamente pelo autor
  if (/Retirada Definitiva/i.test(u) && /Deferid/i.test(u)) return { status: 'Retirado pelo autor', lei: '', ultimoResumo, ultimaData };

  // 4) Aprovado aguardando sanção (autógrafo enviado ao Executivo, sem desfecho ainda)
  if (/Autógrafo/i.test(u)) return { status: 'Aprovado (aguardando sanção)', lei: '', ultimoResumo, ultimaData };

  // 5) Arquivado (último evento real é arquivamento, sem desarquivamento posterior)
  if (/^Arquivo\b/i.test(u)) return { status: 'Arquivado', lei: '', ultimoResumo, ultimaData };

  // 6) Em tramitação (qualquer outro evento em andamento)
  return { status: 'Em tramitação', lei: '', ultimoResumo, ultimaData };
}

const result = {};
const dist = {};
for (const pl in cache) {
  const c = cache[pl];
  const r = classificar(c.tram || '');
  result[pl] = { ...r, ano: c.ano, autor: c.autor };
  dist[r.status] = (dist[r.status] || 0) + 1;
}

writeFileSync(here('./status.json'), JSON.stringify(result));
console.log('=== distribuição de status ===');
Object.entries(dist).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log(String(v).padStart(4), k));
console.log('Total:', Object.keys(result).length);
