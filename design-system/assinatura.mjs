// =============================================================================
// MARCA + ASSINATURA · Central de Campanha Pellizzari
// Fonte única para TODO material HTML autossuficiente que gerarmos.
// Casa com a identidade REAL do dashboard (src/app/globals.css — "paleta quente
// da landing"): gold #D99A2B · brick #B0503F · ink #3A271E · cream #F7F0DA.
//
// Uso:
//   import { brandHead, assinatura } from '../design-system/assinatura.mjs';
//   <style>${brandHead()}</style> ... ${assinatura({ data:'14/07/2026' })}
// =============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const A = JSON.parse(fs.readFileSync(path.join(HERE, '_brand-embed.json'), 'utf8'));

export const logoCreme = A.logoCreme;
export const logoPrincipal = A.logoPrincipal;

// --- Tokens da Central de Campanha (paleta viva do dashboard) ----------------
// Fonte limpa (o painel usa Geist); mantemos stack de sistema como equivalente.
export function brandTokens() {
  return `
:root{
  color-scheme: light;
  --cc-cream:#f7f0da; --cc-cream-2:#faf7ef; --cc-surface:#ffffff; --cc-surface-2:#f3ecdb;
  --cc-ink:#3a271e; --cc-ink-2:#433730; --cc-muted:#8f7d6c; --cc-subtle:#b9a78c;
  --cc-line:#e6d8bb; --cc-line-2:#f3ecdb;
  --cc-brick:#b0503f; --cc-brick-deep:#8c3c2e; --cc-brick-soft:#fbeee9; --cc-brick-ink:#8c3c2e;
  --cc-gold:#d99a2b; --cc-gold-deep:#c6892a; --cc-gold-soft:#fbf3da; --cc-gold-ink:#8c5c19;
  --cc-emerald:#2f8f57; --cc-emerald-soft:#e4f2e8;
  --cc-semdados:#efe7d4;
  --cc-font:"Geist",ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
}`;
}

export function brandHead() {
  return brandTokens();
}

// --- Rodapé fixo de assinatura (discreto) -----------------------------------
// Linha fina: autor numa ponta, contato na outra. opts: { autor, contato }
export function assinatura(opts = {}) {
  const {
    autor = '@caiofarias',
    contato = 'emaildocaio@gmail.com',
    instagram = 'https://instagram.com/' + autor.replace(/^@/, ''),
  } = opts;
  const email = /^[^@\s]+@[^@\s]+$/.test(contato);
  const contatoHTML = email
    ? `<a href="mailto:${esc(contato)}">${esc(contato)}</a>`
    : esc(contato);
  return `
<style>
.cc-assinatura{margin-top:26px;padding-top:12px;border-top:1px solid var(--cc-line);
  display:flex;align-items:center;justify-content:space-between;gap:10px;
  font-family:var(--cc-font);font-size:11.5px;color:var(--cc-subtle);}
.cc-assinatura .cc-by b{font-weight:600;color:var(--cc-muted);}
.cc-assinatura a{color:var(--cc-subtle);text-decoration:none;}
.cc-assinatura a:hover{color:var(--cc-brick);text-decoration:underline;}
.cc-assinatura .cc-by a b{color:var(--cc-muted);}
.cc-assinatura .cc-by a:hover b{color:var(--cc-brick);}
@media print{.cc-assinatura{break-inside:avoid}}
</style>
<footer class="cc-assinatura">
  <span class="cc-by">By <a href="${esc(instagram)}" target="_blank" rel="noopener noreferrer"><b>${esc(autor)}</b></a></span>
  <span class="cc-contato">${contatoHTML}</span>
</footer>`;
}

function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
