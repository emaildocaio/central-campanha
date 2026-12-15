# Agente de publicação no Instagram — @renatopellizzari

Publica **posts, carrosséis e stories estáticos** no Instagram do Pelli a partir de uma
arte final + legenda, usando a integração que já existia (app Meta + n8n + Graph API via
Instagram Login). Fecha a pendência de "publicação/agendamento" do painel de redes.

## Como usar (fluxo do dia a dia)

Diga ao Claude Code, na pasta do projeto:

> "Publica a arte `caminho/arte.jpg` com a legenda `...` no Instagram do Pelli"
> "Sobe esse carrossel: `1.jpg 2.jpg 3.jpg` — legenda `...`"
> "Agenda esse story pra sexta 9h: `story.jpg`"

O Claude roda a **prévia**, te mostra o que vai sair, pede **confirmação** e só então publica.

Ou direto pelo terminal:

```bash
# prévia (não publica nada)
node scripts/ig-publicar.mjs arte.jpg --legenda "Minha legenda #Pelli40"

# publica de verdade
node scripts/ig-publicar.mjs arte.jpg --legenda "Minha legenda #Pelli40" --publicar

# carrossel (tipo inferido: 2+ imagens)
node scripts/ig-publicar.mjs a.jpg b.jpg c.jpg --legenda "..." --publicar

# story estático
node scripts/ig-publicar.mjs story.jpg --tipo story --publicar

# reels (vídeo) com thumbnail e hashtags na legenda
node scripts/ig-publicar.mjs corte.mp4 --legenda "Bom dia! #Pelli40" --thumb capa.jpg --publicar

# agendado (fuso da máquina)
node scripts/ig-publicar.mjs arte.jpg --legenda "..." --agendar "2026-07-20 09:00" --publicar
```

## Reels (vídeo)

Um vídeo (`.mp4/.mov`) vira Reels automaticamente. Diferenças:
- **Legenda + hashtags** vão juntas no mesmo texto (a API não tem campo separado de hashtag).
- **Thumbnail**: `--thumb capa.jpg` (JPEG). Sem isso, o Instagram usa o 1º frame.
- **`--sem-feed`**: publica só na aba Reels (padrão é Reels + feed).
- O vídeo é hospedado no **Supabase Storage** (não no GitHub — vídeo é pesado).
- **Reels é assíncrono**: o webhook responde na hora com `processando` e **não** devolve o link imediatamente. Como o Instagram leva de segundos a alguns minutos processando o vídeo (e o Code node do n8n trava em 60s), a publicação é feita pelo robô **"Pelli IG — Finalizar Reels"**, que avança um passo por execução (cria o container → checa → publica). O `permalink` fica na Data Table `ig_fila_publicacao_pelli`.
- ⚠️ **Esse robô está DESLIGADO** (ver "Robôs desligados" abaixo): depois de enfileirar um Reels é preciso acioná-lo manualmente.
- **Limite de tamanho do Supabase**: o plano free trava upload em 50 MB. Vídeos maiores precisam ser comprimidos antes (ex.: `ffmpeg -i in.mp4 -crf 25 -maxrate 5M -bufsize 10M -movflags +faststart out.mp4`). O Instagram recomprime tudo mesmo, então a perda é imperceptível.

**Setup único do Supabase** (uma vez): no painel do projeto da campanha, Storage → crie um bucket **público** chamado `ig-pelli-videos`; em Settings → API copie a **Project URL** e a chave **service_role** e cole em `scripts/ig-publish.config.json` (`supabaseUrl`, `supabaseServiceKey`). O bucket precisa ser público porque a Meta busca o vídeo pela URL. A chave service_role fica só nesse arquivo local (gitignored).

## Arquitetura

```
  arte(s) local ──▶ scripts/ig-publicar.mjs
                        │  1. sobe a arte no repo público (GitHub API) → URL raw
                        │  2. POST no webhook com { key, media_type, image_urls, caption, agendar_para? }
                        ▼
   n8n: "Pelli IG — Publicar (webhook)"  (POST /webhook/ig-publicar-pelli)
        Normaliza → valida a chave → agendado? 
          ├─ futuro  → grava em ig_fila_publicacao_pelli (status=agendado) e responde
          └─ agora   → lê o token (ig_credenciais_pelli) → "Publicar no IG" (Code) → registra → responde
                        │
                        ▼  Graph API (graph.instagram.com/v23.0, Instagram Login)
             cria container /me/media → publica /me/media_publish → pega permalink

   n8n: "Pelli IG — Publicar agendados"  (schedule a cada 5 min)
        lê a fila (status=agendado, vencidos) → publica cada um → atualiza status
```

### Peças

| Peça | Onde | ID |
|---|---|---|
| Helper local (interface do agente) | `scripts/ig-publicar.mjs` | — |
| Config com webhook + chave (NÃO versionada) | `scripts/ig-publish.config.json` | gitignored |
| Repo de hospedagem das artes (público) | github.com/emaildocaio/ig-pelli-assets | — |
| Workflow webhook (imediato + enfileira) | n8n | `t10NsJhdrlYTIDZP` |
| Workflow scheduler (drena agendados, não-Reels) — **INATIVO** | n8n | `b6pTAuq8qOiT6vlP` |
| Workflow poller de Reels (assíncrono) — **INATIVO** | n8n | `FNncrpkoy7KTC2Cb` |
| Hospedagem de vídeo (Reels) | Supabase Storage (bucket público) | `ig-pelli-videos` |
| Data Table fila + log de publicações | n8n | `ig_fila_publicacao_pelli` / `jY7y2W9EmEtPy2o6` |
| Token 60d (lido, não escrito por aqui) | n8n Data Table | `ig_credenciais_pelli` / `mzVPzUBOsgBDqBUw` |

Endpoint: `POST https://emaildocaio.app.n8n.cloud/webhook/ig-publicar-pelli`
Payload: `{ "key": "...", "media_type": "IMAGE|CAROUSEL|STORIES", "image_urls": ["https://..."], "caption": "...", "agendar_para": "2026-07-20T12:00:00.000Z" (opcional), "job_id": "..." (opcional) }`

## Por que hospedar a mídia

A Graph API **não** aceita upload direto de binário — ela busca a mídia numa **URL
pública** (`image_url` para foto, `video_url` para Reels) ao criar o container. Por isso o
helper hospeda a imagem no repo público `ig-pelli-assets` (URL raw) e o vídeo no bucket
público do Supabase, e passa as URLs. A mídia vai para o Instagram público em segundos de
qualquer forma; para agendamentos, a URL precisa continuar no ar até a hora marcada (repo e
bucket são permanentes).

## Limites e cuidados

- **JPEG apenas** para imagem por URL. PNG costuma falhar — converta antes.
- **Modo desenvolvimento** do app Meta: publica só na conta @renatopellizzari (Testadora).
  Publicação em produção/verificada exigiria Análise do app + Verificação de Negócio.
- **Rate limit** da Graph API: ~100 posts / 24h por conta.
- **Reels**: vídeo `.mp4/.mov` hospedado no Supabase; processamento assíncrono (o motor
  espera até ~4 min o vídeo ficar pronto antes de publicar). Vídeo muito grande/longo ou
  formato incompatível pode estourar o tempo — logado como `erro` na fila.
- A **chave** do webhook fica só em `scripts/ig-publish.config.json` (gitignored) e no nó
  "Chave valida?" do workflow. Para trocar: edite os dois.
- Toda publicação (imediata ou agendada) fica registrada em `ig_fila_publicacao_pelli`
  com `status` (publicado/erro/agendado), `media_id`, `permalink` e `erro`.

## Robôs desligados (disparo manual)

Os dois robôs de fundo ficariam rodando ~1.730 vezes por dia quase sempre sem nada a fazer,
consumindo execuções do n8n. Por isso estão **inativos** de propósito:

| Robô | ID | Status |
|---|---|---|
| Finalizar Reels | `FNncrpkoy7KTC2Cb` | inativo |
| Publicar agendados | `b6pTAuq8qOiT6vlP` | inativo |

**O que continua 100% automático:** foto, carrossel e story **imediatos** (publicam inline
pelo webhook e devolvem o link na hora). Não dependem de robô.

**O que passa a exigir disparo manual:**
- **Reels**: depois de enfileirar, executar o workflow `FNncrpkoy7KTC2Cb` (no n8n, botão
  "Execute workflow", ou pelo Claude com a ferramenta `execute_workflow`). Cada execução
  avança um passo; rodar a cada ~30s até o status virar `publicado` (2 a 3 vezes).
- **Agendados**: o post **não sai sozinho** no horário marcado. Alguém precisa executar
  `b6pTAuq8qOiT6vlP` depois da hora.

Para voltar ao automático, basta reativar (publicar) os workflows no n8n. Se quiser um meio
termo, dá para reativar com frequência menor (Reels a cada 5 min e agendados a cada 15 min
custam ~380 execuções/dia em vez de 1.730).

## Manutenção

- A lógica de publicação (node Code "Publicar no IG") existe **em dois workflows** (webhook
  e scheduler). Se mudar o fluxo da Graph API, atualize nos dois.
- Primeira publicação real é a validação de que o app em modo dev consegue publicar de fato.
  Sugestão: testar primeiro com um **story** (some em 24h) antes de um post permanente.
