import fs from 'node:fs';
import { brandHead, assinatura } from '../design-system/assinatura.mjs';
const p = JSON.parse(fs.readFileSync('scripts/_map-payload.json', 'utf8'));
const DATA_GERACAO = new Date().toLocaleDateString('pt-BR');

// dias até a eleição (04/10/2026)
const hoje = new Date();
const pleito = new Date('2026-10-04T00:00:00');
const DIAS = Math.max(0, Math.round((pleito - hoje) / 86400000));

// totais capital + Pearson por ano (afinidade geográfica das shares por bairro)
const TOT = { 2022: { r: 13704, h: 19656 }, 2024: { r: 6783, h: 11971 } };
function pearson(cross) {
  const rows = Object.values(cross);
  const n = rows.length;
  const sR = rows.reduce((s, x) => s + x.sR, 0) / n, sH = rows.reduce((s, x) => s + x.sH, 0) / n;
  let cov = 0, va = 0, vb = 0;
  for (const x of rows) { const da = x.sR - sR, db = x.sH - sH; cov += da * db; va += da * da; vb += db * db; }
  return cov / Math.sqrt(va * vb);
}
const STATS = {
  2022: { pearson: pearson(p.c2022) },
  2024: { pearson: pearson(p.c2024) },
};

const ANCORAS = ['Centro','Copacabana','Tijuca','Botafogo','Barra da Tijuca',
  'Campo Grande','Bangu','Méier','Jacarepaguá','Santa Cruz','Ilha do Governador','Madureira'];
const geoByName = Object.fromEntries(p.geo.map(g => [g.nome, g]));

function enc(s){return s.normalize('NFD').replace(/[^\w]/g,'_');}
function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}

const paths = p.geo.map(g =>
  `<path id="b-${enc(g.nome)}" d="${g.d}" data-nome="${esc(g.nome)}"></path>`).join('');
const ancoraLabels = ANCORAS.filter(n => geoByName[n]).map(n => {
  const g = geoByName[n];
  return `<text class="anc" x="${g.cx}" y="${g.cy}">${esc(n)}</text>`;
}).join('');

// ---- Camada MUNICIPAL (só 2022 — candidaturas estaduais) -------------------
const muni = JSON.parse(fs.readFileSync('scripts/_muni-payload-2022.json', 'utf8'));
const CATCOR = { CONSOLIDAR: 'var(--cat-consol)', RENATO: 'var(--cat-renato)', HELOISA: 'var(--cat-heloisa)', baixo: 'var(--cc-subtle)' };
const muniPaths = muni.geo.map(g => {
  const c = muni.cross[g.chave];
  const cls = c && c.cat !== 'baixo' ? ` class="mcat-${c.cat}"` : '';
  return `<path id="m-${enc(g.nome)}" d="${g.d}" data-ch="${esc(g.chave)}"${cls}></path>`;
}).join('');
const muniLabels = muni.geo.filter(g => { const c = muni.cross[g.chave]; return c && c.cat === 'CONSOLIDAR'; })
  .map(g => `<text class="anc" x="${g.cx}" y="${g.cy}">${esc(g.nome === 'Rio de Janeiro' ? 'Rio' : g.nome)}</text>`).join('');
// tabela: municípios do interior (exclui capital) por soma de votos
const muniRows = Object.values(muni.cross)
  .filter(x => x.nome.toUpperCase() !== 'RIO DE JANEIRO' && (x.vR + x.vH) > 0)
  .sort((a, b) => (b.vR + b.vH) - (a.vR + a.vH)).slice(0, 20)
  .map(x => `<tr><td><span class="mdot" style="background:${CATCOR[x.cat]}"></span>${esc(x.nome)}<span class="mreg">${esc(x.regiao || '')}</span></td><td class="r">${x.vR}</td><td class="h">${x.vH}</td></tr>`).join('');
// resumo por região (inclui capital)
const regAgg = {};
for (const k in muni.cross) { const x = muni.cross[k]; const r = x.regiao || '—'; (regAgg[r] = regAgg[r] || { vR: 0, vH: 0 }); regAgg[r].vR += x.vR; regAgg[r].vH += x.vH; }
const regRows = Object.entries(regAgg).sort((a, b) => (b[1].vR + b[1].vH) - (a[1].vR + a[1].vH))
  .map(([r, v]) => `<tr><td>${esc(r)}</td><td class="r">${v.vR.toLocaleString('pt-BR')}</td><td class="h">${v.vH.toLocaleString('pt-BR')}</td></tr>`).join('');
const nConsol = Object.values(muni.cross).filter(x => x.cat === 'CONSOLIDAR' && x.nome.toUpperCase() !== 'RIO DE JANEIRO').length;

// ícones (lucide, inline)
const IC = {
  vote:'<path d="m9 12 2 2 4-4"/><path d="M5 7c0-1.1.9-2 2-2h10a2 2 0 0 1 2 2v12H5z"/><path d="M22 19H2"/>',
  landmark:'<line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/>',
  link:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  layers:'<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  calendar:'<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
};
const icon = (k, cls='') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;

const html = `<div id="cc-app">
<style>
${brandHead()}
*{box-sizing:border-box}
#cc-app{background:var(--cc-cream);color:var(--cc-ink);font-family:var(--cc-font);
  font-size:14px;line-height:1.5;-webkit-font-smoothing:antialiased;}
.ic{width:16px;height:16px;display:block}

/* topbar */
.cc-topbar{border-bottom:1px solid var(--cc-line);background:rgba(255,255,255,.85);
  backdrop-filter:blur(6px);}
.cc-topbar .in{max-width:1120px;margin:0 auto;height:56px;display:flex;align-items:center;
  justify-content:space-between;gap:12px;padding:0 24px;}
.cc-topbar .brand{font-size:13px;color:var(--cc-muted);}
.cc-topbar .brand b{color:var(--cc-ink-2);font-weight:600;}
.cc-pill{display:inline-flex;align-items:center;gap:7px;border:1px solid var(--cc-line);
  background:var(--cc-cream-2);border-radius:999px;padding:5px 12px;font-size:12px;color:var(--cc-muted);}
.cc-pill .ic{color:var(--cc-brick);width:14px;height:14px}
.cc-pill b{color:var(--cc-ink);font-weight:700;}

.cc-page{max-width:1120px;margin:0 auto;padding:26px 24px 40px;}

/* page header */
.cc-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px;margin-bottom:18px;}
.cc-eyebrow{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--cc-brick);font-weight:700;margin-bottom:7px;}
.cc-h1{font-size:22px;font-weight:700;letter-spacing:-.01em;margin:0;color:var(--cc-ink);text-wrap:balance;}
.cc-lede{color:var(--cc-muted);font-size:13.5px;max-width:74ch;margin:6px 0 0;}
.cc-badge{display:inline-flex;align-items:center;border-radius:999px;padding:3px 10px;font-size:12px;
  font-weight:600;background:var(--cc-gold-soft);color:var(--cc-gold-ink);}

/* toggle */
.cc-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-bottom:16px;}
.cc-toggle{display:inline-flex;background:var(--cc-surface);border:1px solid var(--cc-line);border-radius:10px;padding:3px;gap:3px;}
.cc-toggle button{font-family:inherit;font-size:13px;font-weight:600;border:0;background:transparent;
  color:var(--cc-muted);padding:6px 16px;border-radius:7px;cursor:pointer;transition:.15s;}
.cc-toggle button[aria-pressed="true"]{background:var(--cc-brick);color:#fff;}
.cc-toggle button:focus-visible{outline:2px solid var(--cc-brick);outline-offset:2px;}
.cc-cargo{font-size:12.5px;color:var(--cc-muted);}

/* kpis */
.cc-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:16px;}
.cc-kpi{background:var(--cc-surface);border:1px solid var(--cc-line);border-radius:12px;padding:15px 16px;
  box-shadow:0 1px 2px rgba(58,39,30,.05);}
.cc-kpi .top{display:flex;align-items:center;justify-content:space-between;}
.cc-kpi .lbl{font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.04em;color:var(--cc-muted);}
.cc-kpi .box{width:30px;height:30px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;}
.cc-kpi .box.gold{background:var(--cc-gold-soft);color:var(--cc-gold-ink);}
.cc-kpi .box.brick{background:var(--cc-brick-soft);color:var(--cc-brick-ink);}
.cc-kpi .box.emerald{background:var(--cc-emerald-soft);color:var(--cc-emerald);}
.cc-kpi .val{font-size:23px;font-weight:700;color:var(--cc-ink);margin-top:9px;font-variant-numeric:tabular-nums;line-height:1.1;}
.cc-kpi .sub{font-size:11.5px;color:var(--cc-muted);margin-top:2px;}

/* card */
.cc-card{background:var(--cc-surface);border:1px solid var(--cc-line);border-radius:12px;
  box-shadow:0 1px 2px rgba(58,39,30,.05);margin-bottom:16px;}
.cc-card > .h{border-bottom:1px solid var(--cc-line-2);padding:14px 18px 11px;}
.cc-card .h h2{font-size:14px;font-weight:600;color:var(--cc-ink-2);margin:0;}
.cc-card .h p{font-size:12px;color:var(--cc-muted);margin:3px 0 0;}
.cc-card > .body{padding:16px 18px;}

/* map */
.cc-mapgrid{display:grid;grid-template-columns:1fr;gap:14px;}
svg#mapa{width:100%;height:auto;display:block;}
svg#mapa path{stroke:#fff;stroke-width:.5;fill:var(--cat-baixo);cursor:pointer;transition:stroke .1s;}
svg#mapa path.cat-CONSOLIDAR{fill:var(--cat-consol);}
svg#mapa path.cat-RENATO{fill:var(--cat-renato);}
svg#mapa path.cat-HELOISA{fill:var(--cat-heloisa);}
svg#mapa path.hot{stroke:var(--cc-ink);stroke-width:1.4;}
text.anc{font-family:var(--cc-font);font-size:8.2px;font-weight:600;fill:var(--cc-ink);
  text-anchor:middle;paint-order:stroke;stroke:#fff;stroke-width:2.4px;pointer-events:none;opacity:.72;}
.cc-maprel{position:relative;}
.cc-tip{position:absolute;pointer-events:none;background:var(--cc-ink);color:#fff;font-size:12px;
  padding:6px 10px;border-radius:7px;opacity:0;transition:opacity .1s;transform:translate(-50%,-118%);
  white-space:nowrap;z-index:5;font-variant-numeric:tabular-nums;box-shadow:0 6px 18px rgba(58,39,30,.22);}
.cc-tip b{display:block;font-size:12.5px;margin-bottom:1px;}
:root{--cat-consol:#3a271e; --cat-renato:#d99a2b; --cat-heloisa:#b0503f; --cat-baixo:#efe7d4;}
.cc-legend{display:flex;flex-wrap:wrap;gap:14px 20px;margin-top:14px;}
.cc-lg{display:flex;align-items:flex-start;gap:8px;max-width:240px;}
.cc-lg .sw{width:14px;height:14px;border-radius:4px;margin-top:2px;flex:0 0 auto;}
.cc-lg b{font-size:13px;color:var(--cc-ink-2)} .cc-lg span{display:block;font-size:11.5px;color:var(--cc-muted);line-height:1.35}

/* tabelas por categoria */
.cc-cols{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;}
.cc-col{background:var(--cc-surface);border:1px solid var(--cc-line);border-radius:12px;overflow:hidden;
  box-shadow:0 1px 2px rgba(58,39,30,.05);border-top:3px solid var(--c);}
.cc-col .ch{padding:13px 16px 10px;}
.cc-col .ch h3{font-size:14px;font-weight:600;margin:0;display:flex;align-items:center;gap:8px;color:var(--cc-ink-2)}
.cc-col .ch .dot{width:11px;height:11px;border-radius:3px;background:var(--c);flex:0 0 auto;}
.cc-col .ch .desc{font-size:11.5px;color:var(--cc-muted);margin:6px 0 0;line-height:1.4;min-height:32px;}
.cc-col .ch .cnt{font-size:11px;color:var(--cc-subtle);font-weight:600;margin-top:6px;text-transform:uppercase;letter-spacing:.04em;}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;}
th,td{text-align:right;padding:6px 6px;font-size:12.5px;border-bottom:1px solid var(--cc-line-2);}
th:first-child,td:first-child{text-align:left;}
thead th{color:var(--cc-subtle);font-weight:600;font-size:10px;letter-spacing:.05em;text-transform:uppercase;}
tbody td:first-child{font-weight:500;color:var(--cc-ink-2)}
td.r{color:var(--cc-gold-deep);font-weight:600;} td.h{color:var(--cc-brick);font-weight:600;}
tbody tr:last-child td{border-bottom:0;}
tbody tr:hover td{background:var(--cc-cream-2);}
.cc-col table{margin:0 4px 6px;width:calc(100% - 8px);}

/* nota + destaque */
.cc-note{background:var(--cc-brick-soft);border:1px solid #f1d8cf;border-radius:10px;padding:14px 16px;margin-top:16px;}
.cc-note h3{font-size:13.5px;margin:0 0 6px;color:var(--cc-brick-ink);font-weight:700;}
.cc-note p{font-size:12.5px;color:var(--cc-ink-2);margin:0 0 6px;max-width:82ch;}
.cc-note strong{color:var(--cc-brick-ink);}
.cc-src{margin-top:14px;font-size:11px;color:var(--cc-subtle);}

/* seção municipal (2022) */
#muni-2022 .cc-mapstate svg{width:100%;height:auto;display:block;}
#muni-2022 .cc-mapstate path{stroke:#fff;stroke-width:.5;fill:var(--cat-baixo);cursor:pointer;transition:stroke .1s;}
#muni-2022 .cc-mapstate path.mcat-CONSOLIDAR{fill:var(--cat-consol);}
#muni-2022 .cc-mapstate path.mcat-RENATO{fill:var(--cat-renato);}
#muni-2022 .cc-mapstate path.mcat-HELOISA{fill:var(--cat-heloisa);}
#muni-2022 .cc-mapstate path.hot{stroke:var(--cc-ink);stroke-width:1.3;}
.cc-muni-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:14px;}
.cc-muni-grid .sub{font-size:11px;color:var(--cc-subtle);font-weight:600;text-transform:uppercase;letter-spacing:.04em;margin:0 0 8px;}
.mdot{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:7px;vertical-align:middle;}
.mreg{display:block;font-size:10.5px;color:var(--cc-subtle);margin-left:16px;margin-top:-1px;}
.cc-muni-tbl{max-height:370px;overflow-y:auto;}
@media(max-width:820px){.cc-muni-grid{grid-template-columns:1fr}}

@media(max-width:820px){.cc-kpis{grid-template-columns:repeat(2,1fr)}.cc-cols{grid-template-columns:1fr}}
@media(max-width:520px){.cc-h1{font-size:19px}}
@media print{.cc-toggle{display:none}.cc-topbar{position:static}.cc-card,.cc-col,.cc-note,.cc-kpi{break-inside:avoid}}
</style>

<div class="cc-topbar"><div class="in">
  <div class="brand">Central de Campanha · <b>Deputado Estadual — Rio de Janeiro</b></div>
  <div class="cc-pill">${icon('calendar')}<span>Eleição 04/10/2026 · <b>faltam ${DIAS} dias</b></span></div>
</div></div>

<div class="cc-page">
  <div class="cc-head">
    <div>
      <div class="cc-eyebrow">Estratégia geográfica · Dobradinha</div>
      <h1 class="cc-h1">Dobradinha — Renato Pellizzari × Heloísa Helena</h1>
      <p class="cc-lede">Onde as duas bases se somam no mapa do Rio: bairros para dobrar juntos, redutos de cada um e onde há espaço para crescer puxando o voto do outro. Votos por bairro, base oficial do TSE.</p>
    </div>
    <span class="cc-badge">Sinergia por bairro</span>
  </div>

  <div class="cc-toolbar">
    <div class="cc-toggle" role="group" aria-label="Ano da eleição">
      <button data-yr="2022" aria-pressed="true">2022</button>
      <button data-yr="2024" aria-pressed="false">2024</button>
    </div>
    <span class="cc-cargo" id="cargo"></span>
  </div>

  <div class="cc-kpis" id="kpis"></div>

  <div class="cc-card">
    <div class="h"><h2>Mapa da dobradinha — por bairro (capital)</h2>
      <p><b style="color:var(--cat-consol)">Marrom</b>: os dois já fortes · <b style="color:var(--cat-renato)">Dourado</b>: reduto do Renato · <b style="color:var(--cat-heloisa)">Telha</b>: reduto da Heloísa. <span style="color:var(--cc-subtle)">Cor pela participação na base de cada um (share), não pelo voto absoluto.</span> Passe o mouse ou toque num bairro.</p>
    </div>
    <div class="body">
      <div class="cc-maprel">
        <svg id="mapa" viewBox="0 0 1000 524" role="img" aria-label="Mapa dos bairros do Rio por categoria de dobradinha">
          <g id="paths">${paths}</g><g>${ancoraLabels}</g>
        </svg>
        <div class="cc-tip" id="tip"></div>
      </div>
      <div class="cc-legend">
        <div class="cc-lg"><span class="sw" style="background:var(--cat-consol)"></span><div><b>Consolidar</b><span>Ambos fortes — defender e maximizar juntos</span></div></div>
        <div class="cc-lg"><span class="sw" style="background:var(--cat-renato)"></span><div><b>Renato ancora</b><span>Reduto dele — leva a Heloísa</span></div></div>
        <div class="cc-lg"><span class="sw" style="background:var(--cat-heloisa)"></span><div><b>Heloísa ancora</b><span>Reduto dela — Renato cresce aqui</span></div></div>
        <div class="cc-lg"><span class="sw" style="background:var(--cat-baixo)"></span><div><b>Baixa densidade</b><span>Nenhum passa de 1% da base</span></div></div>
      </div>
    </div>
  </div>

  <div class="cc-cols" id="cols"></div>

  <div class="cc-card" id="muni-2022">
    <div class="h"><h2>Dobrada por região — municípios do estado (2022)</h2>
      <p>Em 2022 os dois disputaram no estado inteiro. Fora da capital o território é majoritariamente da Heloísa (interior: 18.505 votos dela × 5.730 do Renato) — base para dobradas de expansão pelo interior. Mesmas cores do mapa da capital.</p>
      <p style="margin-top:6px;color:var(--cc-gold-ink)"><b>Como a cor é definida:</b> pela <b>participação de cada município na base do próprio candidato</b> (share), não pelo voto absoluto. Por isso um lugar pode ser "reduto" de quem tem menos votos ali, mas onde ele se concentra mais (ex.: Magé pesa 0,71% da base do Renato e só 0,42% da da Heloísa). Passe o mouse para ver votos e % de cada um.</p></div>
    <div class="body">
      <div class="cc-mapstate cc-maprel">
        <svg viewBox="${muni.vb}" role="img" aria-label="Mapa dos municípios do RJ por categoria de dobradinha (2022)">
          <g id="mpaths">${muniPaths}</g><g>${muniLabels}</g>
        </svg>
        <div class="cc-tip" id="tipM"></div>
      </div>
      <div class="cc-legend">
        <div class="cc-lg"><span class="sw" style="background:var(--cat-consol)"></span><div><b>Consolidar</b><span>Ambos com base — dobrada conjunta</span></div></div>
        <div class="cc-lg"><span class="sw" style="background:var(--cat-renato)"></span><div><b>Renato ancora</b><span>Reduto dele</span></div></div>
        <div class="cc-lg"><span class="sw" style="background:var(--cat-heloisa)"></span><div><b>Heloísa ancora</b><span>Reduto dela — Renato cresce aqui</span></div></div>
        <div class="cc-lg"><span class="sw" style="background:var(--cat-baixo)"></span><div><b>Baixa densidade</b><span>Abaixo de 0,5% da base estadual</span></div></div>
      </div>
      <div class="cc-muni-grid">
        <div>
          <p class="sub">Municípios do interior para dobrada · ${nConsol} de consolidação</p>
          <div class="cc-muni-tbl"><table><thead><tr><th>Município</th><th>Renato</th><th>Heloísa</th></tr></thead><tbody>${muniRows}</tbody></table></div>
        </div>
        <div>
          <p class="sub">Votos por região (estado)</p>
          <table><thead><tr><th>Região</th><th>Renato</th><th>Heloísa</th></tr></thead><tbody>${regRows}</tbody></table>
        </div>
      </div>
    </div>
  </div>

  <div class="cc-note">
    <h3>Atenção: a base da Heloísa mudou entre 2022 e 2024</h3>
    <p>A votação dela se <strong>contraiu para o eixo urbano-central</strong>. Segurou/cresceu na Grande Tijuca, Zona Sul e Centro (Tijuca, Botafogo, Flamengo, Catete, Maracanã); <strong>desmoronou na Zona Oeste e periferia</strong> — Campo Grande −71%, Bangu −65%, Realengo −65%, Padre Miguel −82%, Paciência −88%.</p>
    <p>Prático: dobradinhas de Zona Oeste/periferia no retrato de 2022 <strong>não contam com a base dela hoje</strong>. O território vivo e confiável é Grande Tijuca + Zona Sul + Centro.</p>
  </div>

  <p class="cc-src">Fonte: TSE — votação nominal por seção, atribuída ao bairro real via CEP (capital do RJ). Classificação por participação de cada candidato na própria base (corte de 1%). Renato: Dep. Estadual (2022) / Vereador (2024). Heloísa Helena (REDE): Dep. Federal (2022) / candidata a Vereadora (2024) — suplente, sem mandato.</p>

  ${assinatura({ autor: '@caiofarias', contato: 'emaildocaio@gmail.com' })}
</div>

<script>
const DATA=${JSON.stringify({c2022:p.c2022,c2024:p.c2024})};
const TOT=${JSON.stringify(TOT)};
const PEAR=${JSON.stringify({2022:STATS[2022].pearson,2024:STATS[2024].pearson})};
const CARGO={2022:"Renato: Deputado Estadual · Heloísa: Deputada Federal",2024:"Renato e Heloísa: candidatura a Vereador(a)"};
const CAP={CONSOLIDAR:{t:"Consolidar",c:"var(--cat-consol)",s:"Território comum: defender voto e somar palanque."},
  RENATO:{t:"Renato ancora",c:"var(--cat-renato)",s:"Reduto do Renato onde a Heloísa é fraca — ele abre a porta."},
  HELOISA:{t:"Heloísa ancora",c:"var(--cat-heloisa)",s:"Reduto dela onde o Renato é fraco — ele cresce aqui."}};
const IC={vote:\`${IC.vote}\`,landmark:\`${IC.landmark}\`,link:\`${IC.link}\`,layers:\`${IC.layers}\`};
const fmt=n=>n.toLocaleString('pt-BR');
const pf=x=>(+x).toFixed(2).replace('.',',');
const encJS=s=>s.normalize('NFD').replace(/[^\\w]/g,'_');
let ano="2022";
const paths=[...document.querySelectorAll('#paths path')];
const tip=document.getElementById('tip');const mapa=document.getElementById('mapa');

function kpiCard(lbl,val,sub,ic,tone){return \`<div class="cc-kpi"><div class="top"><span class="lbl">\${lbl}</span>
  <span class="box \${tone}"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">\${IC[ic]}</svg></span></div>
  <div class="val">\${val}</div><div class="sub">\${sub}</div></div>\`;}

function render(){
  const d=DATA['c'+ano];
  document.getElementById('cargo').textContent=CARGO[ano];
  const ms=document.getElementById('muni-2022');if(ms)ms.style.display=(ano==='2022'?'':'none');
  // categorias
  const groups={CONSOLIDAR:[],RENATO:[],HELOISA:[]};
  for(const [nome,rec] of Object.entries(d)){if(groups[rec.cat])groups[rec.cat].push({nome,...rec});}
  // kpis
  document.getElementById('kpis').innerHTML=
    kpiCard('Votos · Renato (capital)',fmt(TOT[ano].r),'Renato Pellizzari','vote','gold')+
    kpiCard('Votos · Heloísa (capital)',fmt(TOT[ano].h),'Heloísa Helena','landmark','brick')+
    kpiCard('Afinidade geográfica',PEAR[ano].toFixed(2).replace('.',','),'correlação das bases por bairro','link','emerald')+
    kpiCard('Bairros de consolidação',groups.CONSOLIDAR.length,'ambos fortes no mesmo bairro','layers','brick');
  // mapa
  for(const el of paths){el.classList.remove('cat-CONSOLIDAR','cat-RENATO','cat-HELOISA');
    const rec=d[el.dataset.nome];if(rec&&rec.cat!=='baixo')el.classList.add('cat-'+rec.cat);}
  // colunas
  const cols=document.getElementById('cols');cols.innerHTML='';
  for(const key of ['CONSOLIDAR','RENATO','HELOISA']){
    const arr=groups[key].sort((a,b)=>(b.sR+b.sH)-(a.sR+a.sH));
    const rows=arr.map(x=>\`<tr data-nome="\${x.nome}"><td>\${x.nome}</td><td class="r">\${x.vR}</td><td class="h">\${x.vH}</td></tr>\`).join('');
    const c=CAP[key];
    cols.insertAdjacentHTML('beforeend',\`<div class="cc-col" style="--c:\${c.c}">
      <div class="ch"><h3><span class="dot"></span>\${c.t}</h3><div class="desc">\${c.s}</div><div class="cnt">\${arr.length} bairros</div></div>
      <table><thead><tr><th>Bairro</th><th>Renato</th><th>Heloísa</th></tr></thead><tbody>\${rows}</tbody></table></div>\`);
  }
  document.querySelectorAll('#cols tr[data-nome]').forEach(tr=>{
    tr.onmouseenter=()=>hot(tr.dataset.nome,true);tr.onmouseleave=()=>hot(tr.dataset.nome,false);});
}
function hot(nome,on){const el=document.getElementById('b-'+encJS(nome));if(el)el.classList.toggle('hot',on);}
for(const el of paths){
  el.addEventListener('mousemove',e=>{const d=DATA['c'+ano][el.dataset.nome];const r=mapa.getBoundingClientRect();
    tip.style.left=(e.clientX-r.left)+'px';tip.style.top=(e.clientY-r.top)+'px';tip.style.opacity='1';
    tip.innerHTML='<b>'+el.dataset.nome+'</b>'+(d?('Renato '+d.vR+' ('+pf(d.sR)+'%) · Heloísa '+d.vH+' ('+pf(d.sH)+'%)'):'sem voto');});
  el.addEventListener('mouseleave',()=>{tip.style.opacity='0';});
}
// tooltip do mapa do estado (municípios)
const MUNI=${JSON.stringify(muni.cross)};
const mpaths=[...document.querySelectorAll('#mpaths path')];
const tipM=document.getElementById('tipM');
const mrel=document.querySelector('#muni-2022 .cc-mapstate');
for(const el of mpaths){
  el.addEventListener('mousemove',e=>{const m=MUNI[el.dataset.ch];const r=mrel.getBoundingClientRect();
    tipM.style.left=(e.clientX-r.left)+'px';tipM.style.top=(e.clientY-r.top)+'px';tipM.style.opacity='1';
    tipM.innerHTML='<b>'+(m?m.nome:el.dataset.ch)+'</b>'+(m?('Renato '+m.vR+' ('+pf(m.sR)+'%) · Heloísa '+m.vH+' ('+pf(m.sH)+'%)'):'sem voto');});
  el.addEventListener('mouseleave',()=>{tipM.style.opacity='0';});
}
document.querySelectorAll('.cc-toggle button').forEach(b=>{b.addEventListener('click',()=>{
  ano=b.dataset.yr;document.querySelectorAll('.cc-toggle button').forEach(x=>x.setAttribute('aria-pressed',x===b));render();});});
render();
</script>
</div>`;

fs.writeFileSync('scripts/mapa-dobradinha.html', html);
console.log('mapa-dobradinha.html (fragmento p/ Artifact) —', html.length, 'bytes');

const standalone = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#b0503f">
<title>Dobradinha — Pellizzari × Heloísa Helena · Central de Campanha</title>
<style>html,body{margin:0;background:#f7f0da}</style>
</head>
<body>
${html}
</body>
</html>`;
fs.writeFileSync('scripts/mapa-dobradinha-standalone.html', standalone);
console.log('mapa-dobradinha-standalone.html (arquivo p/ enviar) —', standalone.length, 'bytes');
