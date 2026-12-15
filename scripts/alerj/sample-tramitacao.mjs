// Amostra fichas de vários anos e imprime a cauda da tramitação, pra desenhar o classificador de status
import { parseCsv, fetchText, htmlToText, extractTramitacao } from './lib.mjs';
import { fileURLToPath } from 'node:url';

const rows = parseCsv(fileURLToPath(new URL('./pls-educacao.csv', import.meta.url)));
// agrupa por ano e pega 2-3 por ano
const byYear = {};
for (const r of rows) (byYear[r.Ano] ??= []).push(r);
const sample = [];
for (const y of Object.keys(byYear).sort()) sample.push(...byYear[y].slice(0, 3));

for (const r of sample) {
  const url = r.Link.split('&Highlight')[0];
  try {
    const html = await fetchText(url);
    const tram = extractTramitacao(htmlToText(html));
    // pega as últimas linhas não vazias
    const lines = tram.split('\n').map(s => s.trim()).filter(Boolean);
    const tail = lines.slice(-8).join(' | ');
    console.log(`\n### ${r.PL} (${r.Ano}) autor=${r.Autor}`);
    console.log('   ' + (tail || '‹sem seção de tramitação›').slice(0, 500));
  } catch (e) {
    console.log(`\n### ${r.PL} (${r.Ano}) — ERRO: ${e.message}`);
  }
}
