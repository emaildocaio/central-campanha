// Baixa a ficha de cada PL e cacheia o texto bruto da tramitação em tramitacoes.json (resumível).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseCsv, fetchText, htmlToText, extractTramitacao } from './lib.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const CACHE = here('./tramitacoes.json');
const rows = parseCsv(here('./pls-educacao.csv'));

const cache = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, 'utf8')) : {};
let done = 0, ok = 0, err = 0, skip = 0;
const CONC = 3;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const pending = rows.filter(r => !cache[r.PL] || cache[r.PL].error);
console.log(`Total ${rows.length} PLs — em cache: ${rows.length - pending.length}, a baixar: ${pending.length}`);

let idx = 0;
async function worker() {
  while (idx < pending.length) {
    const r = pending[idx++];
    const url = r.Link.split('&Highlight')[0];
    try {
      const html = await fetchText(url);
      const full = htmlToText(html);
      const tram = extractTramitacao(full);
      cache[r.PL] = { ano: r.Ano, autor: r.Autor, url, tram };
      ok++;
    } catch (e) {
      cache[r.PL] = { ano: r.Ano, autor: r.Autor, url, error: e.message };
      err++;
    }
    done++;
    await sleep(120);
    if (done % 20 === 0) {
      writeFileSync(CACHE, JSON.stringify(cache));
      process.stdout.write(`\r  ${done}/${pending.length}  ok=${ok} err=${err}   `);
    }
  }
}

await Promise.all(Array.from({ length: CONC }, worker));
writeFileSync(CACHE, JSON.stringify(cache));
console.log(`\nConcluído. ok=${ok} err=${err}. Cache: ${CACHE}`);
