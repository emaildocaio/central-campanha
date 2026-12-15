#!/usr/bin/env node
// Agente de publicação no Instagram @renatopellizzari
// -----------------------------------------------------
// Hospeda a arte final e chama o webhook n8n "Pelli IG — Publicar", que faz o
// content-publishing na Graph API (Instagram Login).
//   - Imagem/carrossel/story  → arte hospedada no repo público (GitHub).
//   - Reels                    → vídeo hospedado no Supabase Storage; thumb no GitHub.
//
// Uso:
//   node scripts/ig-publicar.mjs <arte...> --legenda "texto" [--tipo feed|carrossel|story|reels]
//                                          [--thumb capa.jpg] [--agendar "2026-07-20 09:00"]
//                                          [--sem-feed] [--publicar]
//
// Sem --publicar ele roda em modo PREVIEW (não sobe nada, não publica).
// Config (não versionada): scripts/ig-publish.config.json
//   { webhookUrl, key, assetsRepo, assetsBranch, perfil, supabaseUrl, supabaseServiceKey, videoBucket }

import { readFileSync, existsSync, writeFileSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { basename, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = resolve(__dirname, 'ig-publish.config.json');

const IMG_EXT = ['.jpg', '.jpeg'];
const VIDEO_EXT = ['.mp4', '.mov'];

function die(msg) {
  console.error(`\n❌ ${msg}\n`);
  process.exit(1);
}

// ---- config ----------------------------------------------------------------
if (!existsSync(CONFIG_PATH)) {
  die(`Config não encontrada em ${CONFIG_PATH}. Crie o arquivo com { webhookUrl, key, assetsRepo, assetsBranch, perfil }.`);
}
const cfg = JSON.parse(readFileSync(CONFIG_PATH, 'utf8'));
for (const k of ['webhookUrl', 'key', 'assetsRepo']) {
  if (!cfg[k]) die(`Config incompleta: falta "${k}" em ${CONFIG_PATH}.`);
}
const assetsBranch = cfg.assetsBranch || 'main';
const perfil = cfg.perfil || '@renatopellizzari';
const videoBucket = cfg.videoBucket || 'ig-pelli-videos';

// ---- args ------------------------------------------------------------------
const argv = process.argv.slice(2);
const files = [];
let legenda = '';
let tipoArg = '';
let agendarArg = '';
let thumb = '';
let semFeed = false;
let publicar = false;

for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--legenda' || a === '-l') legenda = argv[++i] ?? '';
  else if (a === '--tipo' || a === '-t') tipoArg = argv[++i] ?? '';
  else if (a === '--agendar' || a === '-a') agendarArg = argv[++i] ?? '';
  else if (a === '--thumb') thumb = argv[++i] ?? '';
  else if (a === '--sem-feed') semFeed = true;
  else if (a === '--publicar' || a === '--confirmar') publicar = true;
  else if (a.startsWith('--legenda=')) legenda = a.slice('--legenda='.length);
  else if (a.startsWith('--tipo=')) tipoArg = a.slice('--tipo='.length);
  else if (a.startsWith('--agendar=')) agendarArg = a.slice('--agendar='.length);
  else if (a.startsWith('--thumb=')) thumb = a.slice('--thumb='.length);
  else if (a.startsWith('-')) die(`Flag desconhecida: ${a}`);
  else files.push(a);
}

if (!files.length) die('Informe ao menos um arquivo. Ex.: node scripts/ig-publicar.mjs arte.jpg --legenda "..."');

// ---- tipo ------------------------------------------------------------------
const TIPO_MAP = {
  feed: 'IMAGE', imagem: 'IMAGE', image: 'IMAGE', foto: 'IMAGE', post: 'IMAGE',
  carrossel: 'CAROUSEL', carousel: 'CAROUSEL',
  story: 'STORIES', stories: 'STORIES',
  reels: 'REELS', reel: 'REELS', video: 'REELS',
};
const isVideoFile = (f) => VIDEO_EXT.includes(extname(f).toLowerCase());

let mediaType;
if (tipoArg) {
  mediaType = TIPO_MAP[tipoArg.toLowerCase()];
  if (!mediaType) die(`Tipo inválido: "${tipoArg}". Use feed, carrossel, story ou reels.`);
} else if (files.length === 1 && isVideoFile(files[0])) {
  mediaType = 'REELS';
} else {
  mediaType = files.length >= 2 ? 'CAROUSEL' : 'IMAGE';
}

// ---- validações por tipo ---------------------------------------------------
if (mediaType === 'REELS') {
  if (files.length !== 1) die(`Reels aceita 1 vídeo (você passou ${files.length} arquivos).`);
  if (!isVideoFile(files[0])) die(`Reels precisa de um vídeo .mp4 ou .mov (recebi ${basename(files[0])}).`);
  if (thumb) {
    if (!existsSync(thumb)) die(`Thumb não encontrada: ${thumb}`);
    if (!IMG_EXT.includes(extname(thumb).toLowerCase())) die(`A thumb deve ser JPEG (recebi ${basename(thumb)}).`);
  }
} else {
  if (thumb) die('--thumb só se aplica a reels.');
  if (mediaType === 'CAROUSEL' && (files.length < 2 || files.length > 10)) {
    die(`Carrossel exige de 2 a 10 imagens (você passou ${files.length}).`);
  }
  if ((mediaType === 'STORIES' || mediaType === 'IMAGE') && files.length !== 1) {
    die(`${mediaType === 'STORIES' ? 'Story' : 'Post de imagem'} aceita 1 arquivo. Para várias, use --tipo carrossel.`);
  }
  for (const f of files) {
    if (!existsSync(f)) die(`Arquivo não encontrado: ${f}`);
    if (!IMG_EXT.includes(extname(f).toLowerCase())) {
      console.warn(`⚠️  ${basename(f)} não é .jpg — a Graph API só publica JPEG por URL. Converta para JPEG antes de publicar.`);
    }
  }
}
if (mediaType === 'REELS' && !existsSync(files[0])) die(`Arquivo não encontrado: ${files[0]}`);

// ---- regra de estilo: proibido travessão -----------------------------------
// Regra fixa da campanha (design-system/voz-e-conteudo.md): nada de travessão
// em nenhuma comunicação. Barra antes de hospedar/publicar.
if (/[—―]/.test(legenda)) {
  const ocorr = legenda.split('\n')
    .map((l, i) => ({ l, n: i + 1 }))
    .filter((x) => /[—―]/.test(x.l))
    .map((x) => `   linha ${x.n}: ${x.l.trim()}`)
    .join('\n');
  die(`A legenda contém TRAVESSÃO (—), proibido na comunicação da campanha (regra em design-system/voz-e-conteudo.md).\n   Troque por vírgula, dois-pontos, parênteses ou uma frase nova. Ocorrência(s):\n${ocorr}`);
}

// ---- agendamento -----------------------------------------------------------
let agendarISO = '';
let agendarHumano = 'agora (imediato)';
if (agendarArg) {
  const d = new Date(agendarArg.replace(' ', 'T'));
  if (isNaN(d.getTime())) die(`Data de agendamento inválida: "${agendarArg}". Use "2026-07-20 09:00" ou ISO.`);
  if (d.getTime() <= Date.now()) die(`A data de agendamento já passou: ${d.toLocaleString('pt-BR')}.`);
  agendarISO = d.toISOString();
  agendarHumano = `${d.toLocaleString('pt-BR')} (fuso local desta máquina)`;
}

const TIPO_LABEL = {
  IMAGE: 'Post de imagem (feed)',
  CAROUSEL: `Carrossel (${files.length} imagens)`,
  STORIES: 'Story estático',
  REELS: 'Reels (vídeo)',
};

// ---- preview ---------------------------------------------------------------
console.log('\n──────────── PRÉVIA DA PUBLICAÇÃO ────────────');
console.log(`Perfil:      ${perfil}`);
console.log(`Tipo:        ${TIPO_LABEL[mediaType]}`);
console.log(`Quando:      ${agendarHumano}`);
if (mediaType === 'REELS') {
  console.log(`Vídeo:       ${basename(files[0])}`);
  console.log(`Thumb:       ${thumb ? basename(thumb) : '(automática — 1º frame)'}`);
  console.log(`No feed:     ${semFeed ? 'não (só na aba Reels)' : 'sim (Reels + feed)'}`);
} else {
  console.log(`Arte(s):     ${files.map((f) => basename(f)).join(', ')}`);
}
console.log(`Legenda:\n${legenda ? legenda.split('\n').map((l) => '  ' + l).join('\n') : '  (sem legenda)'}`);
console.log('──────────────────────────────────────────────');

if (!publicar) {
  console.log('\n🟡 MODO PRÉVIA — nada foi enviado. Rode de novo com --publicar para hospedar e publicar de verdade.\n');
  process.exit(0);
}

// ---- upload de imagem no repo de assets (GitHub) ---------------------------
function uploadImagemGitHub(filePath, remotePath) {
  const content = readFileSync(filePath).toString('base64');
  const bodyFile = resolve(tmpdir(), `ig-up-${Date.now()}-${Math.random().toString(36).slice(2)}.json`);
  writeFileSync(bodyFile, JSON.stringify({ message: `post: ${remotePath}`, content, branch: assetsBranch }));
  try {
    const out = execFileSync('gh', [
      'api', '--method', 'PUT',
      `repos/${cfg.assetsRepo}/contents/${remotePath}`,
      '--input', bodyFile,
    ], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    const url = JSON.parse(out)?.content?.download_url;
    if (!url) throw new Error('resposta do GitHub sem download_url');
    return url;
  } catch (e) {
    throw new Error(`falha ao subir ${basename(filePath)}: ${e.stderr ? String(e.stderr) : e.message}`);
  } finally {
    try { unlinkSync(bodyFile); } catch {}
  }
}

// ---- upload de vídeo no Supabase Storage -----------------------------------
async function uploadVideoSupabase(filePath, remotePath) {
  const base = cfg.supabaseUrl.replace(/\/$/, '');
  const contentType = extname(filePath).toLowerCase() === '.mov' ? 'video/quicktime' : 'video/mp4';
  const buf = readFileSync(filePath);
  const res = await fetch(`${base}/storage/v1/object/${videoBucket}/${remotePath}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.supabaseServiceKey}`,
      apikey: cfg.supabaseServiceKey,
      'Content-Type': contentType,
      'x-upsert': 'true',
    },
    body: buf,
  });
  if (!res.ok) throw new Error(`falha no upload do vídeo pro Supabase (HTTP ${res.status}): ${await res.text()}`);
  return `${base}/storage/v1/object/public/${videoBucket}/${remotePath}`;
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const rand = Math.random().toString(36).slice(2, 8);

// ---- monta payload ---------------------------------------------------------
const payload = { key: cfg.key, media_type: mediaType, caption: legenda, job_id: `${stamp}-${rand}` };
if (agendarISO) payload.agendar_para = agendarISO;

if (mediaType === 'REELS') {
  if (!cfg.supabaseUrl || !cfg.supabaseServiceKey) {
    die(`Reels exige hospedagem de vídeo no Supabase. Preencha "supabaseUrl" e "supabaseServiceKey" em ${CONFIG_PATH}.\n   (Painel Supabase → Storage: crie um bucket público "${videoBucket}"; Settings → API: copie a Project URL e a chave service_role.)`);
  }
  console.log('\n⏫ Hospedando vídeo no Supabase...');
  const videoUrl = await uploadVideoSupabase(files[0], `reels/${stamp}-${rand}${extname(files[0]).toLowerCase()}`);
  console.log(`   ✔ ${basename(files[0])} → ${videoUrl}`);
  payload.video_url = videoUrl;
  payload.image_urls = [];
  if (semFeed) payload.share_to_feed = false;
  if (thumb) {
    console.log('⏫ Hospedando thumb no GitHub...');
    const coverUrl = uploadImagemGitHub(thumb, `covers/${stamp}-${rand}${extname(thumb).toLowerCase()}`);
    console.log(`   ✔ ${basename(thumb)} → ${coverUrl}`);
    payload.cover_url = coverUrl;
  }
} else {
  console.log('\n⏫ Hospedando arte(s) no GitHub...');
  const imageUrls = [];
  files.forEach((f, i) => {
    const remotePath = `posts/${stamp}-${rand}${files.length > 1 ? `-${i + 1}` : ''}${extname(f).toLowerCase()}`;
    const url = uploadImagemGitHub(f, remotePath);
    console.log(`   ✔ ${basename(f)} → ${url}`);
    imageUrls.push(url);
  });
  payload.image_urls = imageUrls;
}

// ---- chamada ao webhook ----------------------------------------------------
console.log(agendarISO ? '\n🗓️  Agendando no n8n...' : `\n📣 Publicando via API...${mediaType === 'REELS' ? ' (Reels processa o vídeo, pode levar 1-2 min)' : ''}`);
const res = await fetch(cfg.webhookUrl, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
});
const text = await res.text();
let data;
try { data = JSON.parse(text); } catch { data = { raw: text }; }

if (!res.ok || data.ok === false) {
  console.error(`\n❌ Não publicou (HTTP ${res.status}).`);
  console.error(`   ${data.erro || data.error || data.raw || text}`);
  console.error(`   job_id: ${payload.job_id} — registrado na Data Table ig_fila_publicacao_pelli.\n`);
  process.exit(1);
}

if (data.status === 'agendado') {
  console.log(`\n✅ Agendado com sucesso para ${agendarHumano}.`);
  console.log(`   O robô "Pelli IG — Publicar agendados" dispara na hora marcada.`);
  console.log(`   job_id: ${data.job_id}\n`);
} else if (data.status === 'processando') {
  console.log(`\n✅ Reel enviado. O Instagram está processando o vídeo.`);
  console.log(`   O robô "Pelli IG — Finalizar Reels" publica assim que ficar pronto (~1 a 3 min).`);
  console.log(`   Acompanhe o status na Data Table ig_fila_publicacao_pelli.`);
  console.log(`   job_id: ${data.job_id || payload.job_id}\n`);
} else {
  console.log(`\n✅ Publicado em ${perfil}!`);
  if (data.permalink) console.log(`   🔗 ${data.permalink}`);
  console.log(`   media_id: ${data.media_id} | job_id: ${payload.job_id}\n`);
}
