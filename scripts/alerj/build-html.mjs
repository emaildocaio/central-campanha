// Gera a página navegável autocontida (HTML único) a partir do CSV + status.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseCsv, canonicalAutorMap, normalizarAutores, splitAutores } from './lib.mjs';
import { partidoDe } from './partidos.mjs';
import { brandTokens, assinatura } from '../../design-system/assinatura.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const rows = parseCsv(here('./pls-educacao.csv'));
const status = JSON.parse(readFileSync(here('./status.json'), 'utf8'));

// normaliza nomes de autor (funde variantes por acento/grafia)
const canon = canonicalAutorMap(rows);
for (const r of rows) r.Autor = normalizarAutores(r.Autor, canon);

const TAGS = { magisterio: 'Magistério', escolar: 'Escolar', educacao: 'Educação', ensino: 'Ensino', creche: 'Creche', alfabetizacao: 'Alfabetização', professor: 'Professor', faetec: 'FAETEC' };

const recs = rows.map((r) => {
  const s = status[r.PL] || {};
  return {
    pl: r.PL,
    ano: +r.Ano,
    data: r.Data,
    autor: r.Autor,
    autores: splitAutores(r.Autor),
    autoresP: splitAutores(r.Autor).map((a) => ({ n: a, p: partidoDe(a) })),
    partidos: [...new Set(splitAutores(r.Autor).map((a) => partidoDe(a)).filter((p) => p && p !== 'Executivo' && p !== 'TCE'))],
    status: s.status || '?',
    lei: s.lei || '',
    ementa: r.Ementa,
    comissoes: r.Comissoes,
    leg: r.Legislatura,
    tags: (r.PalavrasChave || '').split(/[|,;\s]+/).filter((t) => TAGS[t]),
    ult: s.ultimoResumo || '',
    ultData: s.ultimaData || '',
    link: r.Link.split('&Highlight')[0],
  };
});

// distribuição
const dist = {};
for (const r of recs) dist[r.status] = (dist[r.status] || 0) + 1;

// autores por frequência (para o select)
const autorCount = {};
for (const r of recs) for (const a of r.autores) autorCount[a] = (autorCount[a] || 0) + 1;
const autores = Object.keys(autorCount).sort((a, b) => autorCount[b] - autorCount[a] || a.localeCompare(b));

const anos = [...new Set(recs.map((r) => r.ano))].sort((a, b) => b - a);

// partidos presentes (para o filtro), por nº de projetos
const partidoCount = {};
for (const r of recs) for (const p of r.partidos) partidoCount[p] = (partidoCount[p] || 0) + 1;
const partidos = Object.keys(partidoCount).sort((a, b) => partidoCount[b] - partidoCount[a] || a.localeCompare(b));

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const STATUS_META = {
  'Virou lei': { cls: 'lei', ico: '' },
  'Em tramitação': { cls: 'tram', ico: '' },
  'Arquivado': { cls: 'arq', ico: '' },
  'Vetado': { cls: 'veto', ico: '' },
  'Retirado pelo autor': { cls: 'ret', ico: '' },
  'Aprovado (aguardando sanção)': { cls: 'apr', ico: '' },
};

const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>ALERJ · Educação · Atividade Legislativa</title>
<style>
${brandTokens()}
*{box-sizing:border-box}
body{margin:0;background:var(--cc-cream);color:var(--cc-ink);font-family:var(--cc-font);-webkit-font-smoothing:antialiased;line-height:1.5}
.wrap{max-width:1240px;margin:0 auto;padding:26px 20px 40px}
header.top{margin-bottom:18px}
.kicker{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--cc-gold-deep);font-weight:700}
h1{font-size:clamp(22px,3.4vw,30px);margin:6px 0 4px;line-height:1.15;letter-spacing:-.01em}
.sub{color:var(--cc-muted);font-size:14px;max-width:70ch}
/* cards */
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:18px 0 6px}
.card{background:var(--cc-surface);border:1px solid var(--cc-line);border-radius:14px;padding:13px 15px;cursor:pointer;transition:.15s;position:relative;text-align:left}
.card:hover{transform:translateY(-1px);box-shadow:0 6px 18px rgba(58,39,30,.08)}
.card.active{outline:2px solid var(--cc-gold);outline-offset:1px}
.card .n{font-size:26px;font-weight:800;line-height:1;letter-spacing:-.02em}
.card .lbl{font-size:12.5px;color:var(--cc-muted);margin-top:5px;font-weight:600}
.card .bar{height:4px;border-radius:99px;margin-top:9px;background:var(--cc-line-2)}
.card.total .n{color:var(--cc-ink)} .card.total .bar{background:var(--cc-ink)}
.card.lei .n{color:var(--cc-emerald)} .card.lei .bar{background:var(--cc-emerald)}
.card.tram .n{color:var(--cc-gold-deep)} .card.tram .bar{background:var(--cc-gold)}
.card.arq .n{color:var(--cc-muted)} .card.arq .bar{background:var(--cc-subtle)}
.card.veto .n{color:var(--cc-brick)} .card.veto .bar{background:var(--cc-brick)}
/* controls */
.controls{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:18px 0 12px;background:var(--cc-surface);border:1px solid var(--cc-line);border-radius:14px;padding:12px 13px}
.controls input[type=search],.controls select{font-family:inherit;font-size:13.5px;color:var(--cc-ink);background:var(--cc-cream-2);border:1px solid var(--cc-line);border-radius:9px;padding:8px 10px}
.controls input[type=search]{flex:1;min-width:200px}
.controls select{cursor:pointer}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}
.chip{font-size:12.5px;font-weight:600;color:var(--cc-muted);background:var(--cc-surface);border:1px solid var(--cc-line);border-radius:99px;padding:5px 11px;cursor:pointer;transition:.12s}
.chip:hover{border-color:var(--cc-gold)}
.chip.on{background:var(--cc-gold-soft);border-color:var(--cc-gold);color:var(--cc-gold-ink)}
.meta{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin:4px 2px 10px;flex-wrap:wrap}
.count{font-size:13px;color:var(--cc-muted)} .count b{color:var(--cc-ink);font-weight:700}
.btn-clear{font-size:12.5px;color:var(--cc-brick);background:none;border:none;cursor:pointer;font-weight:600;padding:0}
/* table */
.tablewrap{overflow-x:auto;border:1px solid var(--cc-line);border-radius:14px;background:var(--cc-surface)}
table{border-collapse:collapse;width:100%;font-size:13.5px}
thead th{position:sticky;top:0;background:var(--cc-surface-2);text-align:left;font-size:11.5px;letter-spacing:.04em;text-transform:uppercase;color:var(--cc-muted);font-weight:700;padding:11px 12px;border-bottom:1px solid var(--cc-line);cursor:pointer;white-space:nowrap;user-select:none}
thead th.sortable:hover{color:var(--cc-ink)}
thead th .arw{opacity:.4;font-size:10px}
tbody td{padding:11px 12px;border-bottom:1px solid var(--cc-line-2);vertical-align:top}
tbody tr:hover{background:var(--cc-cream-2)}
tbody tr:last-child td{border-bottom:none}
.pl a{color:var(--cc-brick-ink);font-weight:700;text-decoration:none;white-space:nowrap}
.pl a:hover{text-decoration:underline}
.pl .lei{display:block;font-size:11.5px;color:var(--cc-emerald);font-weight:700;margin-top:2px}
.ementa{max-width:440px;color:var(--cc-ink-2)}
.ementa .full{display:none}
.ementa.open .clip{display:none}.ementa.open .full{display:inline}
.more{color:var(--cc-gold-deep);cursor:pointer;font-weight:600;font-size:12px;white-space:nowrap}
.autor{color:var(--cc-ink-2);font-weight:600;min-width:130px;max-width:210px}
.autor .a{display:block;margin-bottom:2px}
.autor .a:last-child{margin-bottom:0}
.pt{display:inline-block;font-size:10px;font-weight:700;letter-spacing:.02em;color:var(--cc-gold-ink);background:var(--cc-gold-soft);border:1px solid var(--cc-line);border-radius:5px;padding:0 5px;margin-left:3px;vertical-align:1px;white-space:nowrap}
.pt.exec{color:var(--cc-brick-ink);background:var(--cc-brick-soft)}
.pt.none{color:var(--cc-subtle);background:transparent;border-color:var(--cc-line-2);font-weight:600}
.badge{display:inline-block;font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:99px;white-space:nowrap}
.badge.lei{background:var(--cc-emerald-soft);color:#1f6b3f}
.badge.tram{background:var(--cc-gold-soft);color:var(--cc-gold-ink)}
.badge.arq{background:var(--cc-surface-2);color:var(--cc-muted)}
.badge.veto{background:var(--cc-brick-soft);color:var(--cc-brick-ink)}
.badge.ret{background:var(--cc-surface-2);color:var(--cc-muted)}
.badge.apr{background:var(--cc-gold-soft);color:var(--cc-gold-ink)}
.ult{font-size:12px;color:var(--cc-muted);max-width:260px}
.ult .d{color:var(--cc-subtle);font-variant-numeric:tabular-nums}
.empty{padding:40px;text-align:center;color:var(--cc-muted)}
@media(max-width:720px){
  /* tabela vira lista de cards */
  table,tbody,tr,td{display:block}
  thead{display:none}
  .tablewrap{overflow-x:visible}
  tbody tr{padding:13px 15px;border-bottom:1px solid var(--cc-line)}
  tbody tr:hover{background:transparent}
  tbody td{border:none;padding:2px 0}
  tbody td.hide{display:none}
  .pl a{font-size:15px}
  .autor{max-width:none;font-size:13px;color:var(--cc-muted);margin-top:1px}
  .autor::before{content:"por "}
  .badge{margin-top:6px}
  .ementa{max-width:none;margin-top:6px;font-size:13px}
}
</style>
</head>
<body>
<div class="wrap">
<header class="top">
  <div class="kicker">Central de Campanha · Inteligência Legislativa</div>
  <h1>Atividade Legislativa da ALERJ em Educação</h1>
  <p class="sub">Base completa dos Projetos de Lei sobre educação na Assembleia Legislativa do Rio de Janeiro, de 2018 a 2026, com o status real de cada um extraído da tramitação oficial. Partido = atual (13ª legislatura, 2023-2027); autores que já não estão na Casa aparecem com o último partido conhecido, ou sem sigla quando não confirmado. Uso interno.</p>
</header>

<section class="cards" id="cards"></section>

<div class="controls">
  <input type="search" id="q" placeholder="Buscar por PL, ementa, autor...">
  <select id="fLeg"><option value="">Legislatura: todas</option><option value="2023-2027">2023 a 2027</option><option value="2019-2023">2019 a 2023</option><option value="2015-2019">2015 a 2019</option></select>
  <select id="fAno"><option value="">Ano: todos</option>${anos.map((a) => `<option value="${a}">${a}</option>`).join('')}</select>
  <select id="fPartido"><option value="">Partido: todos</option>${partidos.map((p) => `<option value="${esc(p)}">${esc(p)} (${partidoCount[p]})</option>`).join('')}</select>
  <select id="fAutor"><option value="">Autor: todos</option>${autores.map((a) => { const p = partidoDe(a); return `<option value="${esc(a)}">${esc(a)}${p ? ' · ' + esc(p) : ''} (${autorCount[a]})</option>`; }).join('')}</select>
</div>
<div class="chips" id="chips"></div>

<div class="meta">
  <div class="count"><b id="cnt">0</b> projetos exibidos <span id="ctx"></span></div>
  <button class="btn-clear" id="clear">Limpar filtros</button>
</div>

<div class="tablewrap">
  <table>
    <thead><tr>
      <th class="sortable" data-k="pl">PL <span class="arw"></span></th>
      <th class="sortable hide" data-k="ano">Ano <span class="arw"></span></th>
      <th class="sortable" data-k="autor">Autor <span class="arw"></span></th>
      <th class="sortable" data-k="status">Status <span class="arw"></span></th>
      <th>Ementa</th>
      <th class="hide">Último andamento</th>
    </tr></thead>
    <tbody id="tb"></tbody>
  </table>
  <div class="empty" id="empty" style="display:none">Nenhum projeto com esses filtros.</div>
</div>

${assinatura({ data: '' }).replace('<div class="cc-assinatura"', '<div class="cc-assinatura" style="max-width:1240px;margin-left:auto;margin-right:auto"')}
</div>

<script>
const DATA = ${JSON.stringify(recs)};
const DIST = ${JSON.stringify(dist)};
const SMETA = ${JSON.stringify(STATUS_META)};
const TAGS = ${JSON.stringify(TAGS)};
const TOTAL = DATA.length;

const state = { q:'', status:'', leg:'', ano:'', partido:'', autor:'', tags:new Set(), sort:'pl', dir:-1 };

// cards
const cardDefs = [
  { key:'', cls:'total', lbl:'Projetos de Lei', n:TOTAL },
  { key:'Virou lei', cls:'lei', lbl:'Viraram lei', n:DIST['Virou lei']||0 },
  { key:'Em tramitação', cls:'tram', lbl:'Em tramitação', n:DIST['Em tramitação']||0 },
  { key:'Arquivado', cls:'arq', lbl:'Arquivados', n:DIST['Arquivado']||0 },
  { key:'Vetado', cls:'veto', lbl:'Vetados', n:(DIST['Vetado']||0)+(DIST['Retirado pelo autor']||0) },
];
const cardsEl = document.getElementById('cards');
cardsEl.innerHTML = cardDefs.map(c=>{
  const pct = Math.round(c.n/TOTAL*100);
  return \`<button class="card \${c.cls}" data-st="\${c.key}"><div class="n">\${c.n}</div><div class="lbl">\${c.lbl}</div><div class="bar" style="width:\${c.key?Math.max(pct,4):100}%"></div></button>\`;
}).join('');
cardsEl.querySelectorAll('.card').forEach(el=>el.onclick=()=>{ state.status = state.status===el.dataset.st?'':el.dataset.st; render(); });

// chips de tema
const chipsEl = document.getElementById('chips');
chipsEl.innerHTML = Object.entries(TAGS).map(([k,v])=>\`<button class="chip" data-t="\${k}">\${v}</button>\`).join('');
chipsEl.querySelectorAll('.chip').forEach(el=>el.onclick=()=>{ const t=el.dataset.t; state.tags.has(t)?state.tags.delete(t):state.tags.add(t); render(); });

// controls
document.getElementById('q').oninput = e=>{ state.q=e.target.value.toLowerCase().trim(); render(); };
document.getElementById('fLeg').onchange = e=>{ state.leg=e.target.value; render(); };
document.getElementById('fAno').onchange = e=>{ state.ano=e.target.value; render(); };
document.getElementById('fPartido').onchange = e=>{ state.partido=e.target.value; render(); };
document.getElementById('fAutor').onchange = e=>{ state.autor=e.target.value; render(); };
document.getElementById('clear').onclick = ()=>{
  Object.assign(state,{q:'',status:'',leg:'',ano:'',partido:'',autor:'',tags:new Set()});
  document.getElementById('q').value=''; document.getElementById('fLeg').value='';
  document.getElementById('fAno').value=''; document.getElementById('fPartido').value=''; document.getElementById('fAutor').value='';
  render();
};
document.querySelectorAll('th.sortable').forEach(th=>th.onclick=()=>{
  const k=th.dataset.k; if(state.sort===k) state.dir*=-1; else { state.sort=k; state.dir=k==='pl'?-1:1; }
  render();
});

function match(r){
  if(state.status && r.status!==state.status) return false;
  if(state.leg && r.leg!==state.leg) return false;
  if(state.ano && r.ano!=state.ano) return false;
  if(state.partido && !r.partidos.includes(state.partido)) return false;
  if(state.autor && !r.autores.includes(state.autor)) return false;
  if(state.tags.size && ![...state.tags].every(t=>r.tags.includes(t))) return false;
  if(state.q){ const h=(r.pl+' '+r.autor+' '+r.ementa+' '+r.lei).toLowerCase(); if(!h.includes(state.q)) return false; }
  return true;
}
function plNum(pl){ const m=pl.match(/(\\d+)\\/(\\d+)/); return m? (+m[2])*100000+(+m[1]) : 0; }
function cmp(a,b){
  const k=state.sort; let x,y;
  if(k==='pl'){x=plNum(a.pl);y=plNum(b.pl);}
  else if(k==='ano'){x=a.ano;y=b.ano;}
  else {x=(a[k]||'').toLowerCase();y=(b[k]||'').toLowerCase();}
  return (x<y?-1:x>y?1:0)*state.dir;
}
function render(){
  // sync UI states
  document.querySelectorAll('.card').forEach(el=>el.classList.toggle('active', el.dataset.st===state.status && state.status!==''));
  document.querySelectorAll('.chip').forEach(el=>el.classList.toggle('on', state.tags.has(el.dataset.t)));
  document.querySelectorAll('th.sortable').forEach(th=>{ const on=th.dataset.k===state.sort; th.querySelector('.arw').textContent = on?(state.dir>0?'▲':'▼'):''; });

  const rows = DATA.filter(match).sort(cmp);
  document.getElementById('cnt').textContent = rows.length;
  const parts=[]; if(state.status)parts.push(state.status); if(state.partido)parts.push(state.partido); if(state.autor)parts.push(state.autor);
  if(state.tags.size)parts.push([...state.tags].map(t=>TAGS[t]).join(' + '));
  document.getElementById('ctx').textContent = parts.length? '· '+parts.join(' · ') : '';

  const tb=document.getElementById('tb');
  document.getElementById('empty').style.display = rows.length?'none':'block';
  tb.innerHTML = rows.map(r=>{
    const m=SMETA[r.status]||{cls:'arq'};
    const emClip = r.ementa.length>150 ? r.ementa.slice(0,150) : r.ementa;
    const emHtml = r.ementa.length>150
      ? \`<span class="clip">\${escape2(emClip)}… </span><span class="full">\${escape2(r.ementa)} </span><span class="more">ver</span>\`
      : escape2(r.ementa);
    const leiHtml = r.lei? \`<span class="lei">✓ \${escape2(r.lei)}</span>\` : (r.status==='Virou lei'?'<span class="lei">✓ sancionado</span>':'');
    const ult = r.ult ? \`\${escape2(r.ult)} <span class="d">\${escape2(fmtData(r.ultData))}</span>\` : '';
    const autorHtml = r.autoresP.map(a=>{
      const cls = a.p==='Executivo'||a.p==='TCE' ? 'pt exec' : 'pt';
      const tag = a.p ? \` <span class="\${cls}">\${escape2(a.p)}</span>\` : '';
      return \`<span class="a">\${escape2(a.n)}\${tag}</span>\`;
    }).join('');
    return \`<tr>
      <td class="pl"><a href="\${escape2(r.link)}" target="_blank" rel="noopener">\${escape2(r.pl)}</a>\${leiHtml}</td>
      <td class="hide">\${r.ano}</td>
      <td class="autor">\${autorHtml}</td>
      <td><span class="badge \${m.cls}">\${escape2(r.status)}</span></td>
      <td class="ementa">\${emHtml}</td>
      <td class="ult hide">\${ult}</td>
    </tr>\`;
  }).join('');
  tb.querySelectorAll('.more').forEach(el=>el.onclick=()=>el.closest('.ementa').classList.toggle('open'));
}
function escape2(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function fmtData(d){ const m=(d||'').match(/(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4})/); return m? m[2].padStart(2,'0')+'/'+m[1].padStart(2,'0')+'/'+m[3] : d; }
render();
</script>
</body>
</html>`;

writeFileSync(here('../../alerj-educacao.html'), html);
console.log('Gerado: alerj-educacao.html (' + recs.length + ' projetos, ' + (html.length / 1024 | 0) + ' KB)');
