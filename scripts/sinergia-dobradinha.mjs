// Sinergia geográfica entre dois candidatos (votos por bairro - capital RJ)
// Uso: node scripts/sinergia-dobradinha.mjs <slugA> <slugB> <ano>
// Ex.:  node scripts/sinergia-dobradinha.mjs renato-pellizzari heloisa-helena 2022
import fs from 'node:fs';
import path from 'node:path';

const [slugA, slugB, anoArg] = process.argv.slice(2);
const ano = Number(anoArg);
const DIR = 'src/data/eleicoes';

function loadBairros(slug, ano) {
  // Renato tem arquivo próprio; demais candidatos ficam em candidatos/
  const candPath = path.join(DIR, 'candidatos', `${slug}-${ano}.json`);
  if (fs.existsSync(candPath)) {
    const j = JSON.parse(fs.readFileSync(candPath, 'utf8'));
    return { nome: j.nome, cargo: j.cargo, partido: j.partido,
             totalCapital: j.totalCapital,
             bairros: j.bairros.map(b => ({ bairro: b.bairro, votos: b.votos })) };
  }
  const own = path.join(DIR, `${slug.replace('renato-pellizzari','renato')}-bairros-${ano}.json`);
  const arr = JSON.parse(fs.readFileSync(own, 'utf8'));
  const total = arr.reduce((s, b) => s + b.votos, 0);
  return { nome: 'Renato Pellizzari', cargo: ano === 2022 ? 'Deputado Estadual' : 'Vereador',
           partido: 'PSB', totalCapital: total,
           bairros: arr.map(b => ({ bairro: b.bairro, votos: b.votos })) };
}

const A = loadBairros(slugA, ano);
const B = loadBairros(slugB, ano);

const mapA = new Map(A.bairros.map(b => [b.bairro, b.votos]));
const mapB = new Map(B.bairros.map(b => [b.bairro, b.votos]));
const totA = A.bairros.reduce((s, b) => s + b.votos, 0);
const totB = B.bairros.reduce((s, b) => s + b.votos, 0);

const bairros = new Set([...mapA.keys(), ...mapB.keys()]);
const rows = [];
for (const b of bairros) {
  const va = mapA.get(b) || 0;
  const vb = mapB.get(b) || 0;
  const pa = va / totA;               // share da base do A neste bairro
  const pb = vb / totB;               // share da base do B neste bairro
  const sinergia = Math.sqrt(pa * pb) * 100; // média geométrica das shares
  rows.push({ bairro: b, va, vb, pa, pb, sinergia, soma: va + vb });
}

// Correlacao de Pearson entre shares por bairro (afinidade geografica global)
const n = rows.length;
const mpa = rows.reduce((s, r) => s + r.pa, 0) / n;
const mpb = rows.reduce((s, r) => s + r.pb, 0) / n;
let cov = 0, sa = 0, sb = 0;
for (const r of rows) { const da = r.pa - mpa, db = r.pb - mpb; cov += da*db; sa += da*da; sb += db*db; }
const pearson = cov / Math.sqrt(sa * sb);

const pct = x => (x * 100).toFixed(2) + '%';
console.log(`\n=== SINERGIA GEOGRÁFICA — ${ano} (capital RJ, votos por bairro) ===`);
console.log(`A: ${A.nome} (${A.cargo}, ${A.partido}) — ${totA.toLocaleString('pt-BR')} votos em bairro`);
console.log(`B: ${B.nome} (${B.cargo}, ${B.partido}) — ${totB.toLocaleString('pt-BR')} votos em bairro`);
console.log(`Correlação geográfica (Pearson das shares por bairro): ${pearson.toFixed(3)}`);
console.log(`Bairros em que AMBOS tiveram voto: ${rows.filter(r => r.va > 0 && r.vb > 0).length} de ${n}\n`);

console.log(`--- TOP 20 SINERGIA (ambos fortes — dobradinha de consolidação) ---`);
console.log('bairro'.padEnd(22), 'A'.padStart(6), 'B'.padStart(6), 'shA'.padStart(7), 'shB'.padStart(7), 'idxSin'.padStart(7));
rows.filter(r => r.va > 0 && r.vb > 0)
    .sort((x, y) => y.sinergia - x.sinergia).slice(0, 20)
    .forEach(r => console.log(r.bairro.padEnd(22), String(r.va).padStart(6), String(r.vb).padStart(6),
      pct(r.pa).padStart(7), pct(r.pb).padStart(7), r.sinergia.toFixed(2).padStart(7)));

// export csv
const out = rows.sort((x,y)=>y.sinergia-x.sinergia)
  .map(r => [r.bairro, r.va, r.vb, r.soma, (r.pa*100).toFixed(3), (r.pb*100).toFixed(3), r.sinergia.toFixed(3)].join(','));
const csv = 'bairro,votos_'+slugA+',votos_'+slugB+',soma,share_'+slugA+'_pct,share_'+slugB+'_pct,idx_sinergia\n'+out.join('\n');
const outfile = path.join('scripts', `sinergia-${slugA}-${slugB}-${ano}.csv`);
fs.writeFileSync(outfile, csv);
console.log(`\nCSV completo salvo em ${outfile}`);
