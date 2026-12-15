// Mescla o CSV base com o status classificado e gera o CSV enriquecido + resumo.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseCsv, canonicalAutorMap, normalizarAutores, splitAutores } from './lib.mjs';
import { partidoDe } from './partidos.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const rows = parseCsv(here('./pls-educacao.csv'));
const status = JSON.parse(readFileSync(here('./status.json'), 'utf8'));

// normaliza nomes de autor (funde variantes por acento/grafia)
const canon = canonicalAutorMap(rows);
for (const r of rows) r.Autor = normalizarAutores(r.Autor, canon);
// partido de cada autor, na mesma ordem (vazio quando desconhecido)
const partidosDe = (autorStr) => splitAutores(autorStr).map((a) => partidoDe(a) || '?').join('; ');

const q = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
const header = ['PL', 'Ano', 'Data', 'Autor', 'Partidos', 'Status', 'Lei', 'Ementa', 'Comissoes', 'Legislatura', 'UltimoEvento', 'DataUltimoEvento', 'Link'];
const out = [header.join(';')];

for (const r of rows) {
  const s = status[r.PL] || {};
  out.push([
    r.PL, r.Ano, r.Data, r.Autor, partidosDe(r.Autor), s.status || '?', s.lei || '',
    r.Ementa, r.Comissoes, r.Legislatura, s.ultimoResumo || '', s.ultimaData || '', r.Link,
  ].map(q).join(';'));
}
writeFileSync(here('./pls-educacao-status.csv'), '﻿' + out.join('\n'));

// ===== Resumo =====
const dist = {}, leisPorAutor = {}, totalPorAutor = {};
const norm = (a) => a.split(/,|;/).map(x => x.trim()).filter(Boolean);
for (const r of rows) {
  const s = status[r.PL] || {};
  dist[s.status] = (dist[s.status] || 0) + 1;
  for (const a of norm(r.Autor)) {
    totalPorAutor[a] = (totalPorAutor[a] || 0) + 1;
    if (s.status === 'Virou lei') leisPorAutor[a] = (leisPorAutor[a] || 0) + 1;
  }
}
console.log('=== STATUS (572 PLs de educação, 2018→2026) ===');
Object.entries(dist).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log('  ' + String(v).padStart(3), k));

console.log('\n=== TOP 15 autores por Nº de PLs que VIRARAM LEI ===');
Object.entries(leisPorAutor).sort((a, b) => b[1] - a[1]).slice(0, 15)
  .forEach(([a, v]) => console.log('  ' + String(v).padStart(3) + ' leis  ' + a + '  (de ' + totalPorAutor[a] + ' PLs)'));

console.log('\n=== TOP 15 autores por Nº TOTAL de PLs de educação ===');
Object.entries(totalPorAutor).sort((a, b) => b[1] - a[1]).slice(0, 15)
  .forEach(([a, v]) => console.log('  ' + String(v).padStart(3) + ' PLs   ' + a + '  (' + (leisPorAutor[a] || 0) + ' viraram lei)'));

console.log('\nCSV gerado: pls-educacao-status.csv');
