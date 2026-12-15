// Gera payload municipal (estado RJ) para o mapa de dobradinha 2022.
import fs from 'node:fs';

const R = JSON.parse(fs.readFileSync('src/data/eleicoes/candidatos/renato-pellizzari-2022.json', 'utf8'));
const H = JSON.parse(fs.readFileSync('src/data/eleicoes/candidatos/heloisa-helena-2022.json', 'utf8'));
const ts = fs.readFileSync('src/lib/rj-municipios-geo.ts', 'utf8');

const chaveNorm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
const vb = (ts.match(/RJ_VIEWBOX\s*=\s*"([^"]+)"/) || [])[1] || '0 0 1000 715';
const geo = [...ts.matchAll(/\{\s*id:\s*"([^"]*)",\s*nome:\s*"([^"]+)",\s*chave:\s*"([^"]+)",\s*cx:\s*([\d.]+),\s*cy:\s*([\d.]+),\s*d:\s*"([^"]+)"\s*\}/g)]
  .map(x => ({ id: x[1], nome: x[2], chave: x[3], cx: +x[4], cy: +x[5], d: x[6] }));

const mR = new Map(R.municipios.map(m => [chaveNorm(m.nome), m]));
const mH = new Map(H.municipios.map(m => [chaveNorm(m.nome), m]));
const tR = R.totalRJ, tH = H.totalRJ;
const CUT = 0.005; // 0,5% da base estadual do candidato

const cross = {};
let semGeoR = [], semGeoH = [];
const chavesGeo = new Set(geo.map(g => g.chave));
for (const k of new Set([...mR.keys(), ...mH.keys()])) {
  if (!chavesGeo.has(k)) { if (mR.has(k)) semGeoR.push(k); if (mH.has(k)) semGeoH.push(k); }
}
for (const g of geo) {
  const r = mR.get(g.chave), h = mH.get(g.chave);
  const vR = r ? r.votos : 0, vH = h ? h.votos : 0;
  const sR = vR / tR, sH = vH / tH;
  const fR = sR >= CUT, fH = sH >= CUT;
  let cat = 'baixo';
  if (fR && fH) cat = 'CONSOLIDAR'; else if (fR) cat = 'RENATO'; else if (fH) cat = 'HELOISA';
  cross[g.chave] = { nome: g.nome, regiao: (r || h)?.regiao ?? null, vR, vH,
    sR: +(sR * 100).toFixed(3), sH: +(sH * 100).toFixed(3), cat };
}

fs.writeFileSync('scripts/_muni-payload-2022.json', JSON.stringify({ vb, tR, tH, geo, cross }));
console.log('ok — municípios geo:', geo.length, '| join sem geo (R/H):', semGeoR.length, '/', semGeoH.length);
if (semGeoR.length || semGeoH.length) console.log('  sem geo:', [...new Set([...semGeoR, ...semGeoH])].join(', '));
const cats = {}; for (const k in cross) cats[cross[k].cat] = (cats[cross[k].cat] || 0) + 1;
console.log('categorias:', JSON.stringify(cats));
