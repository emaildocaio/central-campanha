// =========================================================================
// Payload do mapa de DOBRADAS (Renato × todos os parceiros).
// Junta, num único JSON:
//   - geometria dos bairros da capital (+ Região de Planejamento de cada um)
//   - geometria dos municípios do estado (+ região)
//   - votos por bairro/município de cada candidato × ano
// A classificação (consolidar / reduto de um / reduto do outro) é feita no
// navegador, para permitir trocar de parceiro e de ano sem rebuild.
//
// Uso: node scripts/build-parceiros-payload.mjs
// =========================================================================
import fs from 'node:fs';
import path from 'node:path';

const DIR = 'src/data/eleicoes/candidatos';
const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();

// --- quem entra no painel -------------------------------------------------
// ancora = o candidato de referência; parceiros = dobradas em análise.
const ANCORA = 'renato-pellizzari';
const CURTO = { 'renato-pellizzari': 'Renato' };
const PARCEIROS = [
  { slug: 'marcelo-freixo',    cor: '#2f6f8f', curto: 'Freixo' },
  { slug: 'lindbergh-farias',  cor: '#0e6e62', curto: 'Lindbergh' },
  { slug: 'reimont',           cor: '#8f2f5a', curto: 'Reimont' },
  { slug: 'renan-ferreirinha', cor: '#2f8f57', curto: 'Ferreirinha' },
  { slug: 'tatiana-roque',     cor: '#6f4fa8', curto: 'Tatiana' },
  { slug: 'heloisa-helena',    cor: '#b0503f', curto: 'Heloísa' },
  { slug: 'carlos-minc',       cor: '#159fb5', curto: 'Minc' },
  { slug: 'jari',              cor: '#c0397a', curto: 'Jari' },
  { slug: 'wagner-tavares',    cor: '#2b55b5', curto: 'Wagner' },
  // Sem votação no RJ de 2018 a 2024; a primeira base própria é a de 2026
  // (Dep. Federal). Se faltar o arquivo, entram como "sem histórico".
  { slug: 'ivanir-dos-santos', cor: '#a06a2c', curto: 'Ivanir', nome: 'Ivanir dos Santos' },
  { slug: 'elias-jabbour',     cor: '#4f6f2f', curto: 'Jabbour', nome: 'Elias Jabbour' },
];

// --- geometria: bairros da capital ---------------------------------------
const tsB = fs.readFileSync('src/lib/rio-bairros-geo.ts', 'utf8');
const vbCap = (tsB.match(/RIO_VIEWBOX\s*=\s*"([^"]+)"/) || [])[1] || '0 0 1000 524';
const geoCap = [...tsB.matchAll(/\{\s*nome:\s*"([^"]+)",\s*ra:\s*"([^"]*)",\s*rp:\s*"([^"]*)",\s*d:\s*"([^"]+)",\s*cx:\s*([\d.]+),\s*cy:\s*([\d.]+)\s*\}/g)]
  .map(x => ({ n: x[1], ra: x[2], rp: x[3], d: x[4], cx: +x[5], cy: +x[6] }));

// --- geometria: municípios do estado -------------------------------------
const tsM = fs.readFileSync('src/lib/rj-municipios-geo.ts', 'utf8');
const vbEst = (tsM.match(/RJ_VIEWBOX\s*=\s*"([^"]+)"/) || [])[1] || '0 0 1000 715';
const geoEst = [...tsM.matchAll(/\{\s*id:\s*"([^"]*)",\s*nome:\s*"([^"]+)",\s*chave:\s*"([^"]+)",\s*cx:\s*([\d.]+),\s*cy:\s*([\d.]+),\s*d:\s*"([^"]+)"\s*\}/g)]
  .map(x => ({ n: x[2], ch: x[3], cx: +x[4], cy: +x[5], d: x[6] }));

// --- bases eleitorais -----------------------------------------------------
const chavesGeoCap = new Set(geoCap.map(g => norm(g.n)));
const nomeCapPorChave = Object.fromEntries(geoCap.map(g => [norm(g.n), g.n]));
const chavesGeoEst = new Set(geoEst.map(g => g.ch));
const regiaoPorChave = {};

const base = {};   // "slug|ano" -> { nome, cargo, partido, totRJ, totCap, b:{}, m:{} }
const fichas = {}; // slug -> { nome, cor, anos:[], semDados }
const relato = [];

function carrega(slug, ano) {
  const p = path.join(DIR, `${slug}-${ano}.json`);
  if (!fs.existsSync(p)) return null;
  const j = JSON.parse(fs.readFileSync(p, 'utf8'));
  const b = {}; let foraCap = 0;
  for (const x of j.bairros) {
    const k = norm(x.bairro);
    if (!chavesGeoCap.has(k)) { foraCap += x.votos; continue; }
    b[nomeCapPorChave[k]] = (b[nomeCapPorChave[k]] || 0) + x.votos;
  }
  const m = {}; let foraEst = 0;
  for (const x of j.municipios) {
    const k = norm(x.nome);
    if (!chavesGeoEst.has(k)) { foraEst += x.votos; continue; }
    m[k] = (m[k] || 0) + x.votos;
    if (x.regiao) regiaoPorChave[k] = x.regiao;
  }
  relato.push(`  ${slug}-${ano}: bairros=${Object.keys(b).length} (sem geo: ${foraCap} votos) · municípios=${Object.keys(m).length} (sem geo: ${foraEst} votos)`);
  return { nome: j.nome, cargo: j.cargo, partido: j.partido, totRJ: j.totalRJ, totCap: j.totalCapital, b, m };
}

const ANOS = [2018, 2020, 2022, 2024, 2026];
for (const slug of [ANCORA, ...PARCEIROS.map(p => p.slug)]) {
  const meta = PARCEIROS.find(p => p.slug === slug);
  const anos = [];
  for (const ano of ANOS) {
    const d = carrega(slug, ano);
    if (!d) continue;
    base[`${slug}|${ano}`] = d;
    anos.push(ano);
  }
  const nome = base[`${slug}|${anos[0]}`]?.nome ?? meta?.nome ?? slug;
  fichas[slug] = {
    nome,
    curto: meta?.curto ?? CURTO[slug] ?? nome.split(' ')[0],
    cor: meta?.cor ?? '#d99a2b',
    anos,
    semDados: anos.length === 0,
  };
}

// anos em que a dobrada é comparável: Renato + parceiro na mesma eleição
const anosAncora = new Set(fichas[ANCORA].anos);
for (const slug of Object.keys(fichas)) {
  if (slug === ANCORA) continue;
  fichas[slug].anosPar = fichas[slug].anos.filter(a => anosAncora.has(a));
}

// região de planejamento por bairro (para a matriz da capital)
const rpPorBairro = Object.fromEntries(geoCap.map(g => [g.n, g.rp || '—']));

const out = {
  ancora: ANCORA,
  ordem: PARCEIROS.map(p => p.slug),
  vbCap, vbEst,
  geoCap: geoCap.map(g => ({ n: g.n, rp: g.rp, d: g.d, cx: g.cx, cy: g.cy })),
  geoEst: geoEst.map(g => ({ ...g, reg: regiaoPorChave[g.ch] ?? null })),
  rpPorBairro,
  fichas,
  base,
};
fs.writeFileSync('scripts/_parceiros-payload.json', JSON.stringify(out));

console.log('geo capital:', geoCap.length, 'bairros ·', new Set(geoCap.map(g => g.rp)).size, 'regiões de planejamento');
console.log('geo estado :', geoEst.length, 'municípios ·', new Set(Object.values(regiaoPorChave)).size, 'regiões');
console.log('bases carregadas:');
relato.forEach(l => console.log(l));
console.log('\ndobradas comparáveis (ano em comum com o Renato):');
for (const slug of out.ordem) {
  const f = fichas[slug];
  console.log(`  ${slug.padEnd(20)} ${f.semDados ? 'SEM HISTÓRICO no TSE RJ 2018–2026' : (f.anosPar.join(', ') || 'nenhum ano em comum')}`);
}
console.log('\n_parceiros-payload.json —', fs.statSync('scripts/_parceiros-payload.json').size, 'bytes');
