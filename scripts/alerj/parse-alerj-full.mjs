import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const DIR = "/tmp/alerj";
const saidaCsv = process.argv[2];
const ANO_MIN = 2018;

const LEG = { "10": "2015-2019", "11": "2019-2023", "12": "2023-2027" };
const KW_TRAM = /^(Distribui|Parecer|Of[ií]cio|Redistribui|Vencido|Objeto|Tramita|Reda[çc]|Autógrafo|Emenda|Aprova[çc]ão do Requerimento|Inclus)/i;
const desTag = (s) => s.replace(/<[^>]*>/g, " ").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

const re = /href="([^"]*OpenDocument[^"]*)"[^>]*>([^<]+)<\/a>\s*<\/font>\s*<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>/g;

const bills = new Map(); // num -> {..., kws:Set}
const capAviso = [];

for (const f of readdirSync(DIR).filter((x) => x.endsWith(".html") && !x.startsWith("._"))) {
  const [hid, slugExt] = f.split("_");
  const slug = slugExt.replace(".html", "");
  let html = readFileSync(join(DIR, f), "utf8");
  const nTr = (html.match(/<tr/gi) || []).length;
  if (nTr >= 249) capAviso.push(`${f} (${nTr} linhas)`);

  let m, achou = 0;
  while ((m = re.exec(html))) {
    const [, href, txtRaw, dataCel, autorCel, comCel] = m;
    const txt = desTag(txtRaw);
    const mm = /^(.+?)\s*=>\s*(\d{11})$/.exec(txt);
    if (!mm) continue;
    const ementa = mm[1].trim();
    const num = mm[2];
    if (num.slice(4, 6) !== "03") continue; // 03 = Projeto de Lei
    if (KW_TRAM.test(ementa)) continue;
    if (Number(num.slice(0, 4)) < ANO_MIN) continue;
    achou++;
    let b = bills.get(num);
    if (!b) {
      b = {
        pl: `PL ${parseInt(num.slice(6), 10)}/${num.slice(0, 4)}`,
        num, ano: num.slice(0, 4),
        data: desTag(dataCel), autor: desTag(autorCel),
        ementa, comissoes: desTag(comCel),
        legislatura: LEG[hid] || hid,
        link: href.replace(/&amp;/g, "&"), kws: new Set(),
      };
      bills.set(num, b);
    }
    b.kws.add(slug);
  }
}

const arr = [...bills.values()].sort((a, b) => (a.num < b.num ? 1 : -1));

// CSV
const esc = (s) => `"${String(s).replace(/"/g, '""')}"`;
const linhas = ["PL;Ano;Data;Autor;Ementa;Comissoes;Legislatura;PalavrasChave;Link"];
for (const b of arr)
  linhas.push([b.pl, b.ano, b.data, b.autor, b.ementa, b.comissoes, b.legislatura, [...b.kws].join("|"), b.link].map(esc).join(";"));
writeFileSync(saidaCsv, "﻿" + linhas.join("\n"), "utf8");

// resumo
console.log(`TOTAL de Projetos de Lei (educação, ${ANO_MIN}→hoje): ${arr.length}`);
const porAno = {}; arr.forEach((b) => (porAno[b.ano] = (porAno[b.ano] || 0) + 1));
console.log("Por ano:", Object.entries(porAno).sort().map(([a, n]) => `${a}:${n}`).join("  "));
const porLeg = {}; arr.forEach((b) => (porLeg[b.legislatura] = (porLeg[b.legislatura] || 0) + 1));
console.log("Por legislatura:", JSON.stringify(porLeg));
const porAutor = {}; arr.forEach((b) => b.autor.split(/[,;]/).forEach((a) => { a = a.trim(); if (a && a !== "Poder Executivo") porAutor[a] = (porAutor[a] || 0) + 1; }));
console.log("Top autores:", Object.entries(porAutor).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([a, n]) => `${a} (${n})`).join(", "));
if (capAviso.length) console.log(`\n⚠️ POSSÍVEL TETO (≥249 linhas) em: ${capAviso.join(", ")}`);
else console.log("\n✓ Nenhum arquivo no teto — resultados provavelmente completos.");
