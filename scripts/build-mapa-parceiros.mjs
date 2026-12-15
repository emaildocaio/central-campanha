// =========================================================================
// MAPA DE DOBRADAS — Renato Pellizzari × parceiros (capital + estado).
// Gera o fragmento (Artifact) e o standalone (GitHub Pages / mapa-geo-rj).
//
// Uso: node scripts/build-parceiros-payload.mjs && node scripts/build-mapa-parceiros.mjs
// =========================================================================
import fs from 'node:fs';
import { brandHead, assinatura } from '../design-system/assinatura.mjs';

const P = JSON.parse(fs.readFileSync('scripts/_parceiros-payload.json', 'utf8'));

const hoje = new Date();
const pleito = new Date('2026-10-04T00:00:00');
const DIAS = Math.max(0, Math.round((pleito - hoje) / 86400000));

const enc = s => s.normalize('NFD').replace(/[^\w]/g, '_');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// --- SVGs estáticos (paths + rótulos-âncora) ------------------------------
const ANCORAS = ['Centro', 'Copacabana', 'Tijuca', 'Botafogo', 'Barra da Tijuca',
  'Campo Grande', 'Bangu', 'Méier', 'Jacarepaguá', 'Santa Cruz', 'Ilha do Governador', 'Madureira'];
const geoByName = Object.fromEntries(P.geoCap.map(g => [g.n, g]));

const capPaths = P.geoCap.map(g =>
  `<path id="b-${enc(g.n)}" d="${g.d}" data-n="${esc(g.n)}"></path>`).join('');
const capLabels = ANCORAS.filter(n => geoByName[n]).map(n => {
  const g = geoByName[n];
  return `<text class="anc" x="${g.cx}" y="${g.cy}">${esc(n)}</text>`;
}).join('');

const estPaths = P.geoEst.map(g =>
  `<path id="m-${enc(g.n)}" d="${g.d}" data-ch="${esc(g.ch)}"></path>`).join('');

// --- ícones (lucide, inline) ---------------------------------------------
const IC = {
  vote: '<path d="m9 12 2 2 4-4"/><path d="M5 7c0-1.1.9-2 2-2h10a2 2 0 0 1 2 2v12H5z"/><path d="M22 19H2"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
};
const icon = (k) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;

// --- chips de parceiro ----------------------------------------------------
const chips = P.ordem.map((slug, i) => {
  const f = P.fichas[slug];
  const off = f.semDados ? ' data-sem="1"' : '';
  return `<button class="cc-chip${f.semDados ? ' sem' : ''}" data-slug="${slug}"${off}
    aria-pressed="${i === 0 && !f.semDados ? 'true' : 'false'}" style="--pc:${f.cor}">
    <span class="sw"></span>${esc(f.nome)}${f.semDados ? '<span class="tag">sem base</span>' : ''}</button>`;
}).join('');

const html = `<div id="cc-app">
<style>
${brandHead()}
*{box-sizing:border-box}
#cc-app{background:var(--cc-cream);color:var(--cc-ink);font-family:var(--cc-font);
  font-size:14px;line-height:1.5;-webkit-font-smoothing:antialiased;}
.ic{width:16px;height:16px;display:block}

.cc-topbar{border-bottom:1px solid var(--cc-line);background:rgba(255,255,255,.85);backdrop-filter:blur(6px);}
.cc-topbar .in{max-width:1120px;margin:0 auto;min-height:56px;display:flex;align-items:center;
  justify-content:space-between;gap:12px;padding:8px 24px;flex-wrap:wrap;}
.cc-topbar .brand{font-size:13px;color:var(--cc-muted);}
.cc-topbar .brand b{color:var(--cc-ink-2);font-weight:600;}
.cc-pill{display:inline-flex;align-items:center;gap:7px;border:1px solid var(--cc-line);
  background:var(--cc-cream-2);border-radius:999px;padding:5px 12px;font-size:12px;color:var(--cc-muted);}
.cc-pill .ic{color:var(--cc-brick);width:14px;height:14px}
.cc-pill b{color:var(--cc-ink);font-weight:700;}

.cc-page{max-width:1120px;margin:0 auto;padding:26px 24px 40px;}
.cc-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px;margin-bottom:18px;}
.cc-eyebrow{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--cc-brick);font-weight:700;margin-bottom:7px;}
.cc-h1{font-size:22px;font-weight:700;letter-spacing:-.01em;margin:0;color:var(--cc-ink);text-wrap:balance;}
.cc-lede{color:var(--cc-muted);font-size:13.5px;max-width:74ch;margin:6px 0 0;}
.cc-badge{display:inline-flex;align-items:center;border-radius:999px;padding:3px 10px;font-size:12px;
  font-weight:600;background:var(--cc-gold-soft);color:var(--cc-gold-ink);}

/* seletor de parceiro */
.cc-picker{background:var(--cc-surface);border:1px solid var(--cc-line);border-radius:12px;
  padding:13px 16px 14px;margin-bottom:16px;box-shadow:0 1px 2px rgba(58,39,30,.05);}
.cc-picker .lbl{font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;
  color:var(--cc-subtle);margin-bottom:9px;}
.cc-chips{display:flex;flex-wrap:wrap;gap:8px;}
.cc-chip{font-family:inherit;font-size:13px;font-weight:600;display:inline-flex;align-items:center;gap:7px;
  border:1px solid var(--cc-line);background:var(--cc-cream-2);color:var(--cc-ink-2);
  padding:7px 13px;border-radius:999px;cursor:pointer;transition:.15s;}
.cc-chip .sw{width:10px;height:10px;border-radius:3px;background:var(--pc);flex:0 0 auto;}
.cc-chip:hover{border-color:var(--pc);}
.cc-chip[aria-pressed="true"]{background:var(--pc);border-color:var(--pc);color:#fff;box-shadow:0 2px 6px rgba(58,39,30,.16);}
.cc-chip[aria-pressed="true"] .sw{background:rgba(255,255,255,.85);}
.cc-chip:focus-visible{outline:2px solid var(--cc-ink);outline-offset:2px;}
.cc-chip.sem{opacity:.72;}
.cc-chip .tag{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;
  background:var(--cc-line);color:var(--cc-muted);padding:2px 6px;border-radius:4px;}
.cc-chip[aria-pressed="true"] .tag{background:rgba(255,255,255,.25);color:#fff;}

.cc-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin:14px 0 0;}
.cc-toggle{display:inline-flex;background:var(--cc-cream-2);border:1px solid var(--cc-line);border-radius:10px;padding:3px;gap:3px;}
.cc-toggle button{font-family:inherit;font-size:13px;font-weight:600;border:0;background:transparent;
  color:var(--cc-muted);padding:6px 16px;border-radius:7px;cursor:pointer;transition:.15s;}
.cc-toggle button[aria-pressed="true"]{background:var(--cc-ink);color:#fff;}
.cc-toggle button:disabled{opacity:.38;cursor:not-allowed;}
.cc-cargo{font-size:12.5px;color:var(--cc-muted);}

/* aviso sem dados */
.cc-empty{background:var(--cc-gold-soft);border:1px solid #ecd9a8;border-radius:10px;padding:16px 18px;margin-bottom:16px;}
.cc-empty h3{font-size:14px;margin:0 0 6px;color:var(--cc-gold-ink);font-weight:700;}
.cc-empty p{font-size:12.5px;color:var(--cc-ink-2);margin:0 0 6px;max-width:82ch;}
.cc-empty p:last-child{margin-bottom:0;}

.cc-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:16px;}
.cc-kpi{background:var(--cc-surface);border:1px solid var(--cc-line);border-radius:12px;padding:15px 16px;
  box-shadow:0 1px 2px rgba(58,39,30,.05);}
.cc-kpi .top{display:flex;align-items:center;justify-content:space-between;gap:8px;}
.cc-kpi .lbl{font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.04em;color:var(--cc-muted);}
.cc-kpi .box{width:30px;height:30px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;}
.cc-kpi .box.gold{background:var(--cc-gold-soft);color:var(--cc-gold-ink);}
.cc-kpi .box.parc{background:var(--cc-cream-2);color:var(--cat-parc);}
.cc-kpi .box.emerald{background:var(--cc-emerald-soft);color:var(--cc-emerald);}
.cc-kpi .box.brick{background:var(--cc-brick-soft);color:var(--cc-brick-ink);}
.cc-kpi .val{font-size:23px;font-weight:700;color:var(--cc-ink);margin-top:9px;font-variant-numeric:tabular-nums;line-height:1.1;}
.cc-kpi .sub{font-size:11.5px;color:var(--cc-muted);margin-top:2px;}

.cc-card{background:var(--cc-surface);border:1px solid var(--cc-line);border-radius:12px;
  box-shadow:0 1px 2px rgba(58,39,30,.05);margin-bottom:16px;}
.cc-card > .h{border-bottom:1px solid var(--cc-line-2);padding:14px 18px 11px;}
.cc-card .h h2{font-size:14px;font-weight:600;color:var(--cc-ink-2);margin:0;}
.cc-card .h p{font-size:12px;color:var(--cc-muted);margin:3px 0 0;}
.cc-card > .body{padding:16px 18px;}

svg.mapa{width:100%;height:auto;display:block;}
svg.mapa path{stroke:#fff;stroke-width:.5;fill:var(--cat-baixo);cursor:pointer;transition:stroke .1s;}
svg.mapa path.cat-CONSOLIDAR{fill:var(--cat-consol);}
svg.mapa path.cat-ANCORA{fill:var(--cat-renato);}
svg.mapa path.cat-PARCEIRO{fill:var(--cat-parc);}
svg.mapa path.hot{stroke:var(--cc-ink);stroke-width:1.4;}
text.anc{font-family:var(--cc-font);font-size:8.2px;font-weight:600;fill:var(--cc-ink);
  text-anchor:middle;paint-order:stroke;stroke:#fff;stroke-width:2.4px;pointer-events:none;opacity:.72;}
.cc-maprel{position:relative;}
.cc-tip{position:absolute;pointer-events:none;background:var(--cc-ink);color:#fff;font-size:12px;
  padding:6px 10px;border-radius:7px;opacity:0;transition:opacity .1s;transform:translate(-50%,-118%);
  white-space:nowrap;z-index:5;font-variant-numeric:tabular-nums;box-shadow:0 6px 18px rgba(58,39,30,.22);}
.cc-tip b{display:block;font-size:12.5px;margin-bottom:1px;}
:root{--cat-consol:#3a271e; --cat-renato:#d99a2b; --cat-parc:#b0503f; --cat-baixo:#efe7d4;}
.cc-legend{display:flex;flex-wrap:wrap;gap:14px 20px;margin-top:14px;}
.cc-lg{display:flex;align-items:flex-start;gap:8px;max-width:250px;}
.cc-lg .sw{width:14px;height:14px;border-radius:4px;margin-top:2px;flex:0 0 auto;}
.cc-lg b{font-size:13px;color:var(--cc-ink-2)} .cc-lg span{display:block;font-size:11.5px;color:var(--cc-muted);line-height:1.35}

.cc-cols{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:16px;}
.cc-col{background:var(--cc-surface);border:1px solid var(--cc-line);border-radius:12px;overflow:hidden;
  box-shadow:0 1px 2px rgba(58,39,30,.05);border-top:3px solid var(--c);}
.cc-col .ch{padding:13px 16px 10px;}
.cc-col .ch h3{font-size:14px;font-weight:600;margin:0;display:flex;align-items:center;gap:8px;color:var(--cc-ink-2)}
.cc-col .ch .dot{width:11px;height:11px;border-radius:3px;background:var(--c);flex:0 0 auto;}
.cc-col .ch .desc{font-size:11.5px;color:var(--cc-muted);margin:6px 0 0;line-height:1.4;min-height:32px;}
.cc-col .ch .cnt{font-size:11px;color:var(--cc-subtle);font-weight:600;margin-top:6px;text-transform:uppercase;letter-spacing:.04em;}
.cc-col .tbl{max-height:340px;overflow-y:auto;}

table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;}
th,td{text-align:right;padding:6px;font-size:12.5px;border-bottom:1px solid var(--cc-line-2);}
th:first-child,td:first-child{text-align:left;}
thead th{color:var(--cc-subtle);font-weight:600;font-size:10px;letter-spacing:.05em;text-transform:uppercase;
  position:sticky;top:0;background:var(--cc-surface);z-index:1;}
tbody td:first-child{font-weight:500;color:var(--cc-ink-2)}
td.r{color:var(--cc-gold-deep);font-weight:600;} td.p{color:var(--cat-parc);font-weight:600;}
tbody tr:last-child td{border-bottom:0;}
tbody tr:hover td{background:var(--cc-cream-2);}
.cc-col table{margin:0 4px 6px;width:calc(100% - 8px);}

/* matriz por região */
.cc-matriz{overflow-x:auto;}
.cc-matriz table{min-width:960px;}
.cc-matriz td.cel{position:relative;font-weight:600;color:var(--cc-ink-2);padding:7px 8px;}
.cc-matriz td.cel .bar{position:absolute;inset:2px 3px;border-radius:4px;background:var(--bg);z-index:0;}
.cc-matriz td.cel span{position:relative;z-index:1;display:block;}
.cc-matriz td.cel i{position:relative;z-index:1;display:block;font-style:normal;font-size:10.5px;
  font-weight:600;color:var(--cc-muted);margin-top:1px;letter-spacing:-.01em;}
.cc-matriz td.cel.top i{color:var(--cc-ink-2);}
.cc-matriz td.cel.top{outline:2px solid var(--cc-ink);outline-offset:-2px;border-radius:5px;}
.cc-matriz thead th .sw{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:5px;vertical-align:baseline;}
.cc-matriz thead th.cand{color:var(--cc-ink-2);font-size:10.5px;}
.cc-matriz tfoot td{font-weight:700;color:var(--cc-ink);border-top:2px solid var(--cc-line);font-size:11.5px;}
.cc-sub{font-size:11px;color:var(--cc-subtle);font-weight:600;text-transform:uppercase;letter-spacing:.04em;margin:0 0 8px;}

/* melhor dobrada por região */
.cc-best{display:grid;grid-template-columns:repeat(auto-fill,minmax(228px,1fr));gap:11px;}
.cc-bcard{border:1px solid var(--cc-line);border-radius:10px;padding:11px 13px;background:var(--cc-cream-2);
  border-left:4px solid var(--pc);}
.cc-bcard .reg{font-size:13px;font-weight:700;color:var(--cc-ink);}
.cc-bcard .who{font-size:12.5px;font-weight:600;color:var(--pc);margin-top:3px;}
.cc-bcard .why{font-size:11.5px;color:var(--cc-muted);margin-top:4px;line-height:1.4;}
.cc-bcard .tipo{display:inline-block;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;
  padding:2px 6px;border-radius:4px;margin-top:6px;}
.cc-bcard .tipo.consol{background:var(--cc-emerald-soft);color:var(--cc-emerald);}
.cc-bcard .tipo.expand{background:var(--cc-gold-soft);color:var(--cc-gold-ink);}
.cc-bcard .tipo.puxa{background:var(--cc-brick-soft);color:var(--cc-brick-ink);}

.cc-note{background:var(--cc-brick-soft);border:1px solid #f1d8cf;border-radius:10px;padding:14px 16px;margin-top:16px;}
.cc-note h3{font-size:13.5px;margin:0 0 6px;color:var(--cc-brick-ink);font-weight:700;}
.cc-note p{font-size:12.5px;color:var(--cc-ink-2);margin:0 0 6px;max-width:82ch;}
.cc-note p:last-child{margin-bottom:0;}
.cc-note strong{color:var(--cc-brick-ink);}
.cc-src{margin-top:14px;font-size:11px;color:var(--cc-subtle);line-height:1.6;}

.cc-comofunciona{background:var(--cc-cream-2);border:1px dashed var(--cc-line);border-radius:10px;
  padding:13px 16px;margin-bottom:16px;font-size:12.5px;color:var(--cc-ink-2);line-height:1.55;}
.cc-comofunciona b{color:var(--cc-gold-ink);}

.cc-muni-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:14px;}
.cc-muni-tbl{max-height:370px;overflow-y:auto;}
.mdot{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:7px;vertical-align:middle;}
.mreg{display:block;font-size:10.5px;color:var(--cc-subtle);margin-left:16px;margin-top:-1px;}

@media(max-width:900px){.cc-muni-grid{grid-template-columns:1fr}}
@media(max-width:820px){.cc-kpis{grid-template-columns:repeat(2,1fr)}.cc-cols{grid-template-columns:1fr}}
@media(max-width:520px){.cc-h1{font-size:19px}.cc-page{padding:20px 16px 32px}}
@media print{.cc-picker,.cc-toggle{display:none}.cc-card,.cc-col,.cc-note,.cc-kpi{break-inside:avoid}}
</style>

<div class="cc-topbar"><div class="in">
  <div class="brand">Central de Campanha · <b>Deputado Estadual — Rio de Janeiro</b></div>
  <div class="cc-pill">${icon('calendar')}<span>Eleição 04/10/2026 · <b>${DIAS > 0 ? `faltam ${DIAS} dias` : 'resultado oficial TSE'}</b></span></div>
</div></div>

<div class="cc-page">
  <div class="cc-head">
    <div>
      <div class="cc-eyebrow">Estratégia geográfica · Dobradas</div>
      <h1 class="cc-h1">Mapa das dobradas — Renato Pellizzari × parceiros</h1>
      <p class="cc-lede">Onde a base do Renato encontra a de cada parceiro, bairro a bairro e município a município.
      Escolha o parceiro para ver o mapa da dupla; mais abaixo, a comparação de <b>todos os parceiros por região</b>,
      para decidir quem leva o Renato em qual pedaço do estado. Votos oficiais do TSE.</p>
    </div>
    <span class="cc-badge">Dobradas por região</span>
  </div>

  <div class="cc-picker">
    <div class="lbl">Parceiro de dobrada</div>
    <div class="cc-chips" role="group" aria-label="Parceiro de dobrada">${chips}</div>
    <div class="cc-toolbar">
      <div class="cc-toggle" id="anos" role="group" aria-label="Ano da eleição"></div>
      <span class="cc-cargo" id="cargo"></span>
    </div>
  </div>

  <div id="semdados"></div>
  <div id="painel">
    <div class="cc-kpis" id="kpis"></div>

    <div class="cc-card">
      <div class="h"><h2>Mapa da dobrada — bairros da capital</h2>
        <p><b style="color:var(--cat-consol)">Marrom</b>: os dois já fortes ·
           <b style="color:var(--cat-renato)">Dourado</b>: reduto do Renato ·
           <b id="lgparc" style="color:var(--cat-parc)">Cor do parceiro</b>: reduto do parceiro.
           <span style="color:var(--cc-subtle)">A cor vem da participação do bairro na base de cada um (share), não do voto absoluto.</span>
           Passe o mouse ou toque num bairro.</p>
      </div>
      <div class="body">
        <div class="cc-maprel">
          <svg class="mapa" id="mapaCap" viewBox="${P.vbCap}" role="img" aria-label="Mapa dos bairros do Rio por categoria de dobrada">
            <g id="capPaths">${capPaths}</g><g>${capLabels}</g>
          </svg>
          <div class="cc-tip" id="tipCap"></div>
        </div>
        <div class="cc-legend">
          <div class="cc-lg"><span class="sw" style="background:var(--cat-consol)"></span><div><b>Consolidar</b><span>Ambos fortes — defender e maximizar juntos</span></div></div>
          <div class="cc-lg"><span class="sw" style="background:var(--cat-renato)"></span><div><b>Renato ancora</b><span>Reduto dele — ele leva o parceiro</span></div></div>
          <div class="cc-lg"><span class="sw" style="background:var(--cat-parc)"></span><div><b id="lgparc2">Parceiro ancora</b><span>Reduto do parceiro — Renato cresce aqui</span></div></div>
          <div class="cc-lg"><span class="sw" style="background:var(--cat-baixo)"></span><div><b>Baixa densidade</b><span>Nenhum dos dois passa de 1% da base</span></div></div>
        </div>
      </div>
    </div>

    <div class="cc-cols" id="cols"></div>

    <div class="cc-card" id="cardEstado">
      <div class="h"><h2>Mapa da dobrada — municípios do estado</h2>
        <p>Fora da capital. Mesmas cores. Corte de 0,5% da base estadual de cada um.
        <span style="color:var(--cc-subtle)">Só aparece em anos de eleição estadual (2022 e 2026), quando os dois disputaram o estado inteiro.</span></p>
      </div>
      <div class="body">
        <div class="cc-maprel">
          <svg class="mapa" id="mapaEst" viewBox="${P.vbEst}" role="img" aria-label="Mapa dos municípios do RJ por categoria de dobrada">
            <g id="estPaths">${estPaths}</g><g id="estLabels"></g>
          </svg>
          <div class="cc-tip" id="tipEst"></div>
        </div>
        <div class="cc-muni-grid">
          <div>
            <p class="cc-sub" id="subMuni">Municípios do interior para dobrada</p>
            <div class="cc-muni-tbl"><table>
              <thead><tr><th>Município</th><th>Renato</th><th id="thMuniP">Parceiro</th></tr></thead>
              <tbody id="tbMuni"></tbody></table></div>
          </div>
          <div>
            <p class="cc-sub">Votos por região (estado) — a dupla selecionada</p>
            <table><thead><tr><th>Região</th><th>Renato</th><th id="thRegP">Parceiro</th></tr></thead>
              <tbody id="tbReg"></tbody></table>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- ===================== COMPARATIVO POR REGIÃO ===================== -->
  <div class="cc-card">
    <div class="h"><h2>Todos os parceiros por região — onde cada base mora</h2>
      <p>Comparação de <b>todos</b> os parceiros ao mesmo tempo, independente de quem está selecionado acima.
      Vale também para o quadro "Melhor dobrada por região" logo abaixo.</p>
      <div class="cc-toggle" id="anosComp" role="group" aria-label="Eleição do comparativo" style="margin-top:10px"></div>
    </div>
    <div class="body">
      <div class="cc-comofunciona">
        <b>Como ler:</b> o número grande é a fatia da votação <i>daquele</i> candidato que veio da região —
        se o Renato aparece com 12% na Tijuca, significa que 12 de cada 100 votos dele saíram da Tijuca.
        A fatia mostra <b>onde cada um concentra a base</b>, que é o que importa para montar dobrada.
        <br><b>Embaixo, o voto absoluto</b> — porque as duas coisas contam: 1% da votação do Freixo é muito mais gente
        que 1% da do Renato. A fatia diz <i>onde o parceiro está plantado</i>; o número de votos diz
        <i>quanta gente tem ali para alcançar</i>.
        A barra colorida é a leitura visual da fatia (mais escuro = mais concentrado) e a
        <b>célula com contorno</b> marca o parceiro mais concentrado naquela região.
      </div>

      <p class="cc-sub" id="tituloMatrizCap">Capital — % da base de cada um por Região de Planejamento</p>
      <div class="cc-matriz" id="matrizCap"></div>

      <p class="cc-sub" style="margin-top:22px" id="tituloMatrizEst">Interior do estado — % da base de cada um por região (2022, sem a capital)</p>
      <div class="cc-matriz" id="matrizEst"></div>
    </div>
  </div>

  <div class="cc-card">
    <div class="h"><h2>Melhor dobrada por região</h2>
      <p>Para cada região, o parceiro cuja base mais se encaixa com a do Renato — pelo <b>índice de dobrada</b>
      (média geométrica das duas fatias: alto só quando <i>os dois</i> têm presença ali, não quando só um tem).</p>
    </div>
    <div class="body">
      <p class="cc-sub">Capital · por Região de Planejamento</p>
      <div class="cc-best" id="bestCap"></div>
      <p class="cc-sub" style="margin-top:22px" id="tituloBestEst">Interior do estado · por região (sem a capital)</p>
      <div class="cc-best" id="bestEst"></div>
      <div class="cc-legend" style="margin-top:16px">
        <div class="cc-lg"><span class="sw" style="background:var(--cc-gold)"></span><div><b>Expansão</b><span>O parceiro está bem mais plantado ali que o Renato (fatia 25% maior) — ele abre a porta</span></div></div>
        <div class="cc-lg"><span class="sw" style="background:var(--cc-emerald)"></span><div><b>Consolidação</b><span>Peso parecido nas duas votações — dobrada de defesa e soma</span></div></div>
        <div class="cc-lg"><span class="sw" style="background:var(--cc-brick)"></span><div><b>Renato ancora</b><span>O Renato é quem está mais plantado ali — é ele quem leva o parceiro</span></div></div>
      </div>
    </div>
  </div>

  <div class="cc-note">
    <h3>Avisos antes de decidir por este mapa</h3>
    <p><strong>1. Base da Heloísa mudou entre 2022 e 2024.</strong> A votação dela se contraiu para o eixo urbano-central:
    segurou/cresceu na Grande Tijuca, Zona Sul e Centro; desmoronou na Zona Oeste e periferia (Campo Grande −71%,
    Bangu −65%, Realengo −65%, Padre Miguel −82%, Paciência −88%). Dobradas de Zona Oeste no retrato de 2022 não contam
    com a base dela hoje.</p>
    <p><strong>2. Cargos diferentes, escalas diferentes.</strong> Freixo em 2022 concorreu a Governador (2,3 milhões de votos):
    essa é uma base de voto majoritário, muito mais espalhada e menos transferível que a de um deputado. Leia essa geografia
    como mapa de <i>simpatia do campo</i>, não como voto que se transfere bairro a bairro.</p>
    <p><strong>3. Lindbergh é o parceiro do interior.</strong> É o único da lista cuja base mora majoritariamente fora
    da capital: 93.157 dos 152.219 votos dele em 2022 (61%) vieram do interior, e quase metade da votação total sai só da
    Baixada Fluminense (44.063 votos, 47,3% da base dele). Onde o Renato tem 2.059 votos na Baixada, o Lindbergh tem 44 mil.
    É a dobrada de maior alcance territorial do painel, e a única que muda a escala do jogo fora do Rio.</p>
    <p><strong>4. Jari é um parceiro do Sul Fluminense, não da capital.</strong> 97% da votação dele sai do Médio Paraíba
    (Volta Redonda sozinha deu 26.024 dos 34.199 votos em 2026); na capital foram só 403. O mapa de bairros dele fica
    quase vazio de propósito — a dobrada com o Jari se lê no mapa dos municípios e no comparativo do interior.</p>
    <p><strong>5. Eleição 2026: bairro estimado.</strong> O TSE ainda não publicou o cadastro de locais de votação de 2026;
    o bairro de cada local foi atribuído pelo cadastro de 2022/2024, cobrindo cerca de 99% dos votos da capital.
    Município e região são exatos. Em 2026 o Renato concorreu a Dep. Estadual; Freixo, Lindbergh, Reimont, Tatiana,
    Heloísa, Ferreirinha, Ivanir e Jabbour a Dep. Federal — bases de deputado, comparáveis entre si.</p>
    <p><strong>6. Ivanir dos Santos e Elias Jabbour</strong> não tinham votação no RJ de 2018 a 2024; a primeira base
    própria deles é a de 2026 (Dep. Federal). Por isso aparecem só nesse ano.</p>
  </div>

  <p class="cc-src">Fonte: TSE — votação nominal por seção (RJ), 2018 a 2026 (seções de 2026 publicadas em 06/10/2026; totais
  conferidos com a votação por município e zona). Bairro da capital atribuído pelo local de votação via CEP × RUACEP;
  município e região direto da seção. Classificação por participação de cada candidato na própria base (corte de 1% na capital,
  0,5% no estado). Índice de dobrada = média geométrica das duas fatias. Regiões da capital = Regiões de Planejamento (Prefeitura do Rio).
  Renato Pellizzari: Dep. Estadual (2022 e 2026) / Vereador (2024). Lindbergh Farias: Dep. Federal (2022 e 2026), PT.
  Carlos Minc e Jari: Dep. Estadual (2022 e 2026), PSB. Wagner Tavares: Vereador (2024) / Dep. Estadual (2026), PSB.
  Renan Ferreirinha: Dep. Federal (2022 e 2026), PSD.</p>

  ${assinatura({ autor: '@caiofarias', contato: 'emaildocaio@gmail.com' })}
</div>

<script>
const P=${JSON.stringify({ ancora: P.ancora, ordem: P.ordem, fichas: P.fichas, base: P.base, rpPorBairro: P.rpPorBairro, geoEstMeta: P.geoEst.map(g => ({ n: g.n, ch: g.ch, reg: g.reg, cx: g.cx, cy: g.cy })) })};
const A=P.ancora, FICHAS=P.fichas, BASE=P.base;
const CORTE_CAP=1.0, CORTE_EST=0.5;
const fmt=n=>n.toLocaleString('pt-BR');
const pf=x=>(+x).toFixed(2).replace('.',',');
const p1=x=>(+x).toFixed(1).replace('.',',');
const encJS=s=>s.normalize('NFD').replace(/[^\\w]/g,'_');
const escJS=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const IC=${JSON.stringify(IC)};
const REG_EST={}; const NOME_MUNI={};
for(const g of P.geoEstMeta){REG_EST[g.ch]=g.reg||'—';NOME_MUNI[g.ch]=g.n;}

// ---- estado da tela ----
let slug=P.ordem.find(s=>!FICHAS[s].semDados);
// abre no ano mais recente da dupla
const ultimo=a=>(a||[])[(a||[]).length-1];
let ano=ultimo(FICHAS[slug].anosPar);

const el=id=>document.getElementById(id);
const capPaths=[...document.querySelectorAll('#capPaths path')];
const estPaths=[...document.querySelectorAll('#estPaths path')];

// ---- cálculo do cruzamento da dupla ----
function cruza(slugP,ano){
  const a=BASE[A+'|'+ano], b=BASE[slugP+'|'+ano];
  if(!a||!b)return null;
  const totA=Object.values(a.b).reduce((s,v)=>s+v,0), totB=Object.values(b.b).reduce((s,v)=>s+v,0);
  const bairros={};
  for(const n of new Set([...Object.keys(a.b),...Object.keys(b.b)])){
    const vR=a.b[n]||0, vP=b.b[n]||0;
    const sR=totA?vR/totA*100:0, sP=totB?vP/totB*100:0;
    let cat='baixo';
    const fR=sR>=CORTE_CAP, fP=sP>=CORTE_CAP;
    if(fR&&fP)cat='CONSOLIDAR'; else if(fR)cat='ANCORA'; else if(fP)cat='PARCEIRO';
    bairros[n]={vR,vP,sR,sP,cat};
  }
  // Pearson das fatias por bairro = o quanto as duas bases moram nos mesmos lugares
  const rows=Object.values(bairros), n=rows.length;
  const mR=rows.reduce((s,x)=>s+x.sR,0)/n, mP=rows.reduce((s,x)=>s+x.sP,0)/n;
  let cov=0,va=0,vb=0;
  for(const x of rows){const dr=x.sR-mR,dp=x.sP-mP;cov+=dr*dp;va+=dr*dr;vb+=dp*dp;}
  const pearson=(va&&vb)?cov/Math.sqrt(va*vb):0;

  // municípios (só faz sentido quando os dois disputaram o estado)
  const totMA=Object.values(a.m).reduce((s,v)=>s+v,0), totMB=Object.values(b.m).reduce((s,v)=>s+v,0);
  const estadual=Object.keys(a.m).length>1&&Object.keys(b.m).length>1;
  const munis={};
  if(estadual){
    for(const ch of new Set([...Object.keys(a.m),...Object.keys(b.m)])){
      const vR=a.m[ch]||0,vP=b.m[ch]||0;
      const sR=totMA?vR/totMA*100:0,sP=totMB?vP/totMB*100:0;
      let cat='baixo';
      const fR=sR>=CORTE_EST,fP=sP>=CORTE_EST;
      if(fR&&fP)cat='CONSOLIDAR'; else if(fR)cat='ANCORA'; else if(fP)cat='PARCEIRO';
      munis[ch]={nome:NOME_MUNI[ch]||ch,regiao:REG_EST[ch],vR,vP,sR,sP,cat};
    }
  }
  return {a,b,totA,totB,bairros,pearson,munis,estadual};
}

// ---- KPIs ----
function kpi(lbl,val,sub,ic,tone){return \`<div class="cc-kpi"><div class="top"><span class="lbl">\${lbl}</span>
  <span class="box \${tone}"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">\${IC[ic]}</svg></span></div>
  <div class="val">\${val}</div><div class="sub">\${sub}</div></div>\`;}

function leituraAfinidade(r){
  if(r>=.75)return'bases quase idênticas — dobrada de reforço, pouco terreno novo';
  if(r>=.5) return'bases parecidas — somam onde já são fortes';
  if(r>=.25)return'bases parcialmente sobrepostas — soma e abre terreno';
  if(r>=0)  return'bases pouco parecidas — dobrada de expansão';
  return'bases opostas no mapa — cada um domina onde o outro não vai';
}

// ---- render principal ----
function render(){
  const f=FICHAS[slug];
  document.documentElement.style.setProperty('--cat-parc',f.cor);

  // chips
  document.querySelectorAll('.cc-chip').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.slug===slug)));

  // sem histórico
  if(f.semDados){
    el('painel').style.display='none';
    el('anos').innerHTML='';el('cargo').textContent='';
    el('semdados').innerHTML=\`<div class="cc-empty"><h3>\${escJS(f.nome)} não tem votação própria no TSE (RJ, 2018–2026)</h3>
      <p>Procuramos a votação nominal por seção do Rio nas cinco eleições que temos em base — 2018, 2020, 2022, 2024 e 2026 —
      e não há candidatura registrada com esse nome. Sem votos, não há base geográfica para mapear: qualquer mapa aqui seria inventado.</p>
      <p><b>O que dá para fazer:</b> tratar a dobrada como <b>aliança de público e agenda</b>, não de transferência de voto.
      Havendo candidatura registrada em 2026, ou aparecendo votação em ano/estado que ainda não baixamos, basta acrescentar
      o SQ da candidatura em <code>scripts/gerar-candidatos.mjs</code> e o mapa passa a existir.</p></div>\`;
    return;
  }
  el('semdados').innerHTML='';el('painel').style.display='';

  // anos disponíveis para a dupla
  const anos=f.anosPar||[];
  if(!anos.includes(ano))ano=ultimo(anos);
  el('anos').innerHTML=anos.map(y=>\`<button data-yr="\${y}" aria-pressed="\${String(y===ano)}">\${y}</button>\`).join('');
  el('anos').querySelectorAll('button').forEach(b=>b.onclick=()=>{ano=+b.dataset.yr;render();});

  const X=cruza(slug,ano);
  if(!X)return;
  el('cargo').textContent=\`Renato: \${X.a.cargo} (\${X.a.partido||'—'}) · \${f.nome}: \${X.b.cargo} (\${X.b.partido||'—'})\`;
  el('lgparc').textContent=f.nome;
  el('lgparc2').textContent=f.nome+' ancora';

  const grupos={CONSOLIDAR:[],ANCORA:[],PARCEIRO:[]};
  for(const [n,rec] of Object.entries(X.bairros))if(grupos[rec.cat])grupos[rec.cat].push({n,...rec});

  el('kpis').innerHTML=
    kpi('Votos · Renato (capital)',fmt(X.totA),'Renato Pellizzari · '+ano,'vote','gold')+
    kpi('Votos · '+escJS(f.nome)+' (capital)',fmt(X.totB),X.b.cargo+' · '+ano,'users','parc')+
    kpi('Afinidade geográfica',pf(X.pearson),leituraAfinidade(X.pearson),'link','emerald')+
    kpi('Bairros de consolidação',grupos.CONSOLIDAR.length,'os dois acima de 1% da base','layers','brick');

  // mapa capital
  for(const p of capPaths){
    p.classList.remove('cat-CONSOLIDAR','cat-ANCORA','cat-PARCEIRO');
    const rec=X.bairros[p.dataset.n];
    if(rec&&rec.cat!=='baixo')p.classList.add('cat-'+rec.cat);
  }

  // colunas
  const CAP={CONSOLIDAR:{t:'Consolidar',c:'var(--cat-consol)',s:'Território comum: defender voto e somar palanque.'},
    ANCORA:{t:'Renato ancora',c:'var(--cat-renato)',s:'Reduto do Renato onde o parceiro é fraco — ele abre a porta.'},
    PARCEIRO:{t:escJS(f.nome)+' ancora',c:f.cor,s:'Reduto do parceiro onde o Renato é fraco — ele cresce aqui.'}};
  const cols=el('cols');cols.innerHTML='';
  for(const key of ['CONSOLIDAR','ANCORA','PARCEIRO']){
    const arr=grupos[key].sort((x,y)=>(y.sR+y.sP)-(x.sR+x.sP));
    const rows=arr.map(x=>\`<tr data-n="\${escJS(x.n)}"><td>\${escJS(x.n)}</td><td class="r">\${fmt(x.vR)}</td><td class="p">\${fmt(x.vP)}</td></tr>\`).join('');
    const c=CAP[key];
    cols.insertAdjacentHTML('beforeend',\`<div class="cc-col" style="--c:\${c.c}">
      <div class="ch"><h3><span class="dot"></span>\${c.t}</h3><div class="desc">\${c.s}</div><div class="cnt">\${arr.length} bairros</div></div>
      <div class="tbl"><table><thead><tr><th>Bairro</th><th>Renato</th><th>\${escJS(f.curto)}</th></tr></thead><tbody>\${rows}</tbody></table></div></div>\`);
  }
  document.querySelectorAll('#cols tr[data-n]').forEach(tr=>{
    tr.onmouseenter=()=>hot(tr.dataset.n,true);tr.onmouseleave=()=>hot(tr.dataset.n,false);});

  // mapa estado
  const cardE=el('cardEstado');
  if(!X.estadual){cardE.style.display='none';}
  else{
    cardE.style.display='';
    for(const p of estPaths){
      p.classList.remove('cat-CONSOLIDAR','cat-ANCORA','cat-PARCEIRO');
      const rec=X.munis[p.dataset.ch];
      if(rec&&rec.cat!=='baixo')p.classList.add('cat-'+rec.cat);
    }
    const CATCOR={CONSOLIDAR:'var(--cat-consol)',ANCORA:'var(--cat-renato)',PARCEIRO:'var(--cat-parc)',baixo:'var(--cc-subtle)'};
    const inter=Object.values(X.munis).filter(x=>x.nome.toUpperCase()!=='RIO DE JANEIRO'&&(x.vR+x.vP)>0)
      .sort((a,b)=>(b.vR+b.vP)-(a.vR+a.vP)).slice(0,25);
    const nCons=Object.values(X.munis).filter(x=>x.cat==='CONSOLIDAR'&&x.nome.toUpperCase()!=='RIO DE JANEIRO').length;
    el('subMuni').textContent=\`Municípios do interior para dobrada · \${nCons} de consolidação\`;
    el('thMuniP').textContent=f.curto;
    el('thRegP').textContent=f.curto;
    el('tbMuni').innerHTML=inter.map(x=>\`<tr><td><span class="mdot" style="background:\${CATCOR[x.cat]}"></span>\${escJS(x.nome)}<span class="mreg">\${escJS(x.regiao||'')}</span></td><td class="r">\${fmt(x.vR)}</td><td class="p">\${fmt(x.vP)}</td></tr>\`).join('');
    const agg={};
    for(const k in X.munis){const x=X.munis[k];const r=x.regiao||'—';(agg[r]=agg[r]||{vR:0,vP:0});agg[r].vR+=x.vR;agg[r].vP+=x.vP;}
    el('tbReg').innerHTML=Object.entries(agg).sort((a,b)=>(b[1].vR+b[1].vP)-(a[1].vR+a[1].vP))
      .map(([r,v])=>\`<tr><td>\${escJS(r)}</td><td class="r">\${fmt(v.vR)}</td><td class="p">\${fmt(v.vP)}</td></tr>\`).join('');
    // rótulos só nos municípios de consolidação — o resto do mapa vira sopa de letra
    el('estLabels').innerHTML=P.geoEstMeta
      .filter(g=>X.munis[g.ch]&&X.munis[g.ch].cat==='CONSOLIDAR')
      .map(g=>\`<text class="anc" x="\${g.cx}" y="\${g.cy}">\${escJS(g.n==='Rio de Janeiro'?'Rio':g.n)}</text>\`).join('');
  }
}
function hot(n,on){const e=document.getElementById('b-'+encJS(n));if(e)e.classList.toggle('hot',on);}

// ---- tooltips ----
function liga(paths,tipId,svgId,dados){
  const tip=el(tipId),svg=el(svgId);
  for(const p of paths){
    const mostra=e=>{const d=dados(p);const r=svg.getBoundingClientRect();
      const cx=(e.touches?e.touches[0].clientX:e.clientX)-r.left;
      const cy=(e.touches?e.touches[0].clientY:e.clientY)-r.top;
      tip.style.left=cx+'px';tip.style.top=cy+'px';tip.style.opacity='1';tip.innerHTML=d;};
    p.addEventListener('mousemove',mostra);
    p.addEventListener('touchstart',mostra,{passive:true});
    p.addEventListener('mouseleave',()=>{tip.style.opacity='0';});
  }
}
liga(capPaths,'tipCap','mapaCap',p=>{
  const X=cruza(slug,ano);const d=X&&X.bairros[p.dataset.n];const f=FICHAS[slug];
  return '<b>'+escJS(p.dataset.n)+'</b>'+(d?('Renato '+fmt(d.vR)+' ('+pf(d.sR)+'%) · '+escJS(f.curto)+' '+fmt(d.vP)+' ('+pf(d.sP)+'%)'):'sem voto');});
liga(estPaths,'tipEst','mapaEst',p=>{
  const X=cruza(slug,ano);const d=X&&X.munis[p.dataset.ch];const f=FICHAS[slug];
  return '<b>'+escJS(NOME_MUNI[p.dataset.ch]||p.dataset.ch)+'</b>'+(d?('Renato '+fmt(d.vR)+' ('+pf(d.sR)+'%) · '+escJS(f.curto)+' '+fmt(d.vP)+' ('+pf(d.sP)+'%)'):'sem voto');});

// =================== COMPARATIVO POR REGIÃO (todos) ===================
// Ano de comparação: só as eleições estaduais/gerais, em que todos disputaram
// o estado inteiro (2022 e 2026). Abre na mais recente; troca pelos botões.
const ANOS_COMP=[2022,2026].filter(y=>BASE[A+'|'+y]);
let ANO_COMP=ANOS_COMP[ANOS_COMP.length-1];
let COMPS=[];

function agregaCapital(slugX){
  const b=BASE[slugX+'|'+ANO_COMP];if(!b)return null;
  const tot=Object.values(b.b).reduce((s,v)=>s+v,0);
  const out={};
  for(const [n,v] of Object.entries(b.b)){const rp=P.rpPorBairro[n]||'—';out[rp]=(out[rp]||0)+v;}
  return {tot,out};
}
// Interior: a capital fica de fora de propósito. Com ela dentro, "Metropolitana"
// come 80% da base de todo mundo e a tabela vira uma linha só — o que interessa
// aqui é onde cada um pega voto FORA do Rio.
const CH_CAPITAL='RIO DE JANEIRO';
function agregaEstado(slugX){
  const b=BASE[slugX+'|'+ANO_COMP];if(!b)return null;
  let tot=0;const out={};
  for(const [ch,v] of Object.entries(b.m)){
    if(ch===CH_CAPITAL)continue;
    tot+=v;const r=REG_EST[ch]||'—';out[r]=(out[r]||0)+v;
  }
  return {tot,out};
}

function matriz(alvo,agg,titulo){
  const dados={};for(const s of COMPS)dados[s]=agg(s);
  const regioes=new Set();for(const s of COMPS)Object.keys(dados[s].out).forEach(r=>regioes.add(r));
  // ordena regiões pelo peso na base do Renato (o que mais importa pra ele)
  const ordem=[...regioes].sort((x,y)=>(dados[A].out[y]||0)-(dados[A].out[x]||0));
  const share=(s,r)=>dados[s].tot?(dados[s].out[r]||0)/dados[s].tot*100:0;
  const maxS=Math.max(...COMPS.flatMap(s=>ordem.map(r=>share(s,r))));

  const head=COMPS.map(s=>\`<th class="cand"><span class="sw" style="background:\${s===A?'var(--cc-gold)':FICHAS[s].cor}"></span>\${escJS(FICHAS[s].curto)}</th>\`).join('');
  const body=ordem.map(r=>{
    const parc=COMPS.filter(s=>s!==A);
    const top=parc.reduce((b,s)=>share(s,r)>share(b,r)?s:b,parc[0]);
    const cels=COMPS.map(s=>{
      const v=share(s,r);const cor=s===A?'#d99a2b':FICHAS[s].cor;
      const alpha=maxS?Math.min(.42,v/maxS*.42):0;
      // fatia em cima, voto absoluto embaixo: 1% do Freixo é MUITA gente,
      // 1% do Renato são 137 votos — só o percentual esconde isso.
      return \`<td class="cel\${s===top?' top':''}" style="--bg:\${hexA(cor,alpha)}"><div class="bar"></div><span>\${p1(v)}%</span><i>\${fmt(dados[s].out[r]||0)} votos</i></td>\`;
    }).join('');
    return \`<tr><td>\${escJS(r)}</td>\${cels}</tr>\`;
  }).join('');
  const foot=\`<tr><td>Total</td>\`+
    COMPS.map(s=>\`<td>\${fmt(dados[s].tot)}</td>\`).join('')+'</tr>';
  el(alvo).innerHTML=\`<table><thead><tr><th>\${titulo}</th>\${head}</tr></thead>
    <tbody>\${body}</tbody><tfoot>\${foot}</tfoot></table>\`;
  return {dados,ordem,share};
}
function hexA(hex,a){const h=hex.replace('#','');const n=parseInt(h.length===3?h.split('').map(c=>c+c).join(''):h,16);
  return \`rgba(\${(n>>16)&255},\${(n>>8)&255},\${n&255},\${a.toFixed(3)})\`;}

function melhores(alvo,M){
  const {ordem,share,dados}=M;const parc=COMPS.filter(s=>s!==A);
  const votos=(s,r)=>dados[s].out[r]||0;
  el(alvo).innerHTML=ordem.map(r=>{
    const sr=share(A,r);
    const rank=parc.map(s=>({s,sp:share(s,r),idx:Math.sqrt(sr*share(s,r))})).sort((a,b)=>b.idx-a.idx);
    const win=rank[0];if(!win||!win.idx)return'';
    // razão entre as duas fatias: quanto o parceiro está MAIS concentrado ali
    // que o Renato. Só chamamos de expansão quando a diferença é de verdade
    // (25% pra cima), senão quase toda região viraria "expansão" por 1 ponto.
    const razao=sr?win.sp/sr:Infinity;
    const tipo=razao>=1.25?'expand':(razao<=0.8?'puxa':'consol');
    const label={expand:'Expansão',consol:'Consolidação',puxa:'Renato ancora'}[tipo];
    const nomeC=escJS(FICHAS[win.s].curto);
    const vr=fmt(votos(A,r)), vp=fmt(votos(win.s,r));
    const why=tipo==='expand'
      ? \`\${p1(win.sp)}% da votação de \${nomeC} sai daqui (\${vp} votos) contra \${p1(sr)}% da do Renato (\${vr}) — quem já está plantado ali é \${nomeC}, e é quem apresenta o Renato.\`
      : tipo==='puxa'
      ? \`\${p1(sr)}% da votação do Renato sai daqui (\${vr} votos) contra \${p1(win.sp)}% da de \${nomeC} (\${vp}) — aqui quem leva o parceiro é o Renato.\`
      : \`Peso parecido: \${p1(sr)}% da votação do Renato (\${vr} votos) e \${p1(win.sp)}% da de \${nomeC} (\${vp}) — território de soma, não de conquista.\`;
    const vice=rank[1]?\` · 2º: \${escJS(FICHAS[rank[1].s].curto)}\`:'';
    return \`<div class="cc-bcard" style="--pc:\${FICHAS[win.s].cor}">
      <div class="reg">\${escJS(r)}</div>
      <div class="who">\${escJS(FICHAS[win.s].nome)}\${vice}</div>
      <div class="why">\${why}</div>
      <span class="tipo \${tipo}">\${label}</span></div>\`;
  }).join('');
}

function renderComp(){
  COMPS=[A,...P.ordem.filter(s=>!FICHAS[s].semDados&&BASE[s+'|'+ANO_COMP])];
  el('anosComp').innerHTML=ANOS_COMP.map(y=>\`<button data-yr="\${y}" aria-pressed="\${String(y===ANO_COMP)}">\${y}</button>\`).join('');
  el('anosComp').querySelectorAll('button').forEach(b=>b.onclick=()=>{ANO_COMP=+b.dataset.yr;renderComp();});
  const MCap=matriz('matrizCap',agregaCapital,'Região de Planejamento');
  const MEst=matriz('matrizEst',agregaEstado,'Região do estado');
  melhores('bestCap',MCap);
  melhores('bestEst',MEst);
  el('tituloMatrizCap').textContent=\`Capital — % da base de cada um por Região de Planejamento (\${ANO_COMP})\`;
  el('tituloMatrizEst').textContent=\`Interior do estado — % da base de cada um por região (\${ANO_COMP}, sem a capital)\`;
  el('tituloBestEst').textContent=\`Interior do estado · por região (\${ANO_COMP}, sem a capital)\`;
}
renderComp();

// ---- chips ----
document.querySelectorAll('.cc-chip').forEach(b=>b.onclick=()=>{slug=b.dataset.slug;render();});
render();
</script>
</div>`;

fs.writeFileSync('scripts/mapa-parceiros.html', html);
console.log('mapa-parceiros.html (fragmento p/ Artifact) —', html.length, 'bytes');

const standalone = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#b0503f">
<title>Dobradas — Pellizzari × parceiros · Central de Campanha</title>
<style>html,body{margin:0;background:#f7f0da}</style>
</head>
<body>
${html}
</body>
</html>`;
fs.writeFileSync('scripts/mapa-parceiros-standalone.html', standalone);
console.log('mapa-parceiros-standalone.html (p/ mapa-geo-rj) —', standalone.length, 'bytes');
