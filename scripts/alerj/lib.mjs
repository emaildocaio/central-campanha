// Utilitários compartilhados para o levantamento de status da ALERJ
import { readFileSync } from 'node:fs';

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36';

// Parser de CSV com aspas e separador ';' (formato do pls-educacao.csv)
export function parseCsv(path) {
  const raw = readFileSync(path, 'utf8').replace(/^﻿/, '');
  const rows = [];
  let field = '', row = [], inQ = false;
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (inQ) {
      if (c === '"') {
        if (raw[i + 1] === '"') { field += '"'; i++; }
        else inQ = false;
      } else field += c;
    } else {
      if (c === '"') inQ = true;
      else if (c === ';') { row.push(field); field = ''; }
      else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
      else if (c === '\r') { /* skip */ }
      else field += c;
    }
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  const header = rows.shift();
  return rows.filter(r => r.length > 1 && r[0]).map(r => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])));
}

// baixa uma URL (segue certificado inválido via node fetch já ok; alerj é http)
export async function fetchText(url, { timeout = 20000, retries = 2 } = {}) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), timeout);
      const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: ctrl.signal });
      clearTimeout(t);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const buf = Buffer.from(await res.arrayBuffer());
      // páginas ALERJ são latin-1 / windows-1252
      return new TextDecoder('latin1').decode(buf);
    } catch (e) {
      if (attempt === retries) throw e;
      await new Promise(r => setTimeout(r, 800 * (attempt + 1)));
    }
  }
}

// remove tags e normaliza entidades básicas + espaços
export function htmlToText(html) {
  let t = html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ');
  t = t.replace(/<[^>]+>/g, ' ');
  t = t.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&gt;/g, '>').replace(/&lt;/g, '<')
       .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&ordm;|&#186;/g, 'º').replace(/&ordf;|&#170;/g, 'ª');
  t = t.replace(/&aacute;/g,'á').replace(/&eacute;/g,'é').replace(/&iacute;/g,'í').replace(/&oacute;/g,'ó')
       .replace(/&uacute;/g,'ú').replace(/&atilde;/g,'ã').replace(/&otilde;/g,'õ').replace(/&ccedil;/g,'ç')
       .replace(/&acirc;/g,'â').replace(/&ecirc;/g,'ê').replace(/&ocirc;/g,'ô').replace(/&agrave;/g,'à');
  t = t.replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').replace(/\n{2,}/g, '\n');
  return t.trim();
}

// chave de comparação de nome: sem acento, minúsculo, espaços colapsados
const autorKey = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const numDiacriticos = (s) => (s.normalize('NFD').match(/[̀-ͯ]/g) || []).length;

// separa a string de autores em nomes individuais
export function splitAutores(str) {
  return String(str || '').split(/,|;/).map((x) => x.trim()).filter(Boolean);
}

// constrói o mapa variante->forma canônica (acentuada) a partir de todas as linhas
export function canonicalAutorMap(rows) {
  const count = {};
  for (const r of rows) for (const a of splitAutores(r.Autor)) count[a] = (count[a] || 0) + 1;
  const groups = {};
  for (const a in count) (groups[autorKey(a)] ??= []).push(a);
  const map = {};
  for (const k in groups) {
    // canônica = mais diacríticos; empate = mais frequente; empate = alfabética
    const canon = groups[k].sort((a, b) =>
      numDiacriticos(b) - numDiacriticos(a) || count[b] - count[a] || a.localeCompare(b, 'pt'))[0];
    for (const v of groups[k]) map[v] = canon;
  }
  return map;
}

// aplica o mapa canônico à string de autores (preservando a ordem e a separação)
export function normalizarAutores(str, map) {
  return splitAutores(str).map((a) => map[a] || a).join(', ');
}

// extrai apenas a seção de tramitação da ficha
export function extractTramitacao(text) {
  const idx = text.search(/TRAMITA[ÇC][ÃA]O DO/i);
  return idx >= 0 ? text.slice(idx) : '';
}
