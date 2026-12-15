# Handoff: LP Pedir Material — Campanha Pellizzari 40004

## Overview
Landing page mobile-first para apoiadores pedirem material de campanha (adesivo, bandeira, santinho etc.) de Renato Pellizzari, candidato a Deputado Estadual RJ 2026 (PSB, número 40004). O formulário grava na tabela `pedidos_material` do Supabase (projeto "Devolver") via Edge Function `pedir-material`, que também dispara email de notificação.

## About the Design Files
Os arquivos deste pacote são **referências de design em HTML** — protótipos que mostram aparência e comportamento pretendidos, não código de produção para copiar diretamente. A tarefa é **recriar/evoluir esta página no ambiente que você escolher** (o protótipo é HTML+JS puro com um runtime próprio de template; recomenda-se recriar como página estática ou React simples, hospedável no GitHub Pages como as demais LPs da campanha).

`LP Pedir Material.dc.html` usa um formato próprio (`<x-dc>` + classe `Component`): o template HTML fica entre `<x-dc>`, e a lógica (estado, máscara de telefone, envio) na classe JS no final do arquivo. Todos os estilos são inline.

## Fidelity
**High-fidelity**: cores, tipografia, espaçamentos e copy são finais. Recriar fielmente.

## Objetivo desta evolução (pedido do usuário)
1. **Mais campos** (a definir pelo usuário).
2. **Busca de endereço por CEP**: acrescentar campo CEP e preencher endereço automaticamente via API ViaCEP (`https://viacep.com.br/ws/{cep}/json/` — retorna logradouro, bairro, localidade, uf). Ao resolver o CEP: preencher município (e selecionar no dropdown se for do RJ), bairro (selecionar no dropdown se município = Rio de Janeiro), e logradouro no campo endereço, deixando só número/complemento para digitar.
3. Reduzir fricção geral de preenchimento.

## Screens / Views

### Página única (mobile-first, coluna central max-width 440px, padding 22px 20px 30px, gap 18px)
Fundo branco #FFFFFF. Ordem dos elementos:

1. **Logo** — `assets/logo-lockup.png` (lockup "É outra história / PELLIZZARI / DEPUTADO ESTADUAL 40004"), width 100%.
2. **Título H1** — "PEÇA SEU MATERIAL DE CAMPANHA": fonte Block Berthold, uppercase, clamp(1.8rem,8vw,2.3rem), line-height 1.08, cor #2D5659; a palavra "MATERIAL" em #D4472A com o sublinhado `img/rabisco.png` (position absolute, bottom -11px, height 11px, width 100%).
3. **Parágrafo** — Poppins 1rem, cor #5a5a50, max-width 38ch. Copy: "Quer espalhar a campanha 40004 no seu bairro? Diga o que você precisa e a nossa equipe entra em contato para combinar a entrega."
4. **Card do formulário** — fundo #FEFCF3, borda 1px #EFD98B, radius 24px, sombra 0 16px 38px rgba(45,86,89,.18), padding 1.7rem 1.4rem; `img/faisca.png` decorativa (absolute, top -20px, right 22px, height 46px).
5. **Mosaico** — `assets/pelli-mosaico.png`, width 100%, radius 16px.
6. **Rodapé legal** — Poppins .78rem, #8a8a80, centralizado: "ELEIÇÃO 2026 RENATO DA COSTA PELLIZZARI DEPUTADO ESTADUAL · CNPJ 68.415.449/0001-54".

### Campos do formulário (gap 1rem, labels Poppins 600 .9rem #2B2B2B, gap label→input .35rem)
Inputs: fundo #EFD98B, sem borda, radius 14px, padding .9rem 1rem, Poppins 1rem #2B2B2B; placeholder #8a7a3f opacity .75.
Selects: idem + padding-right 2.6rem, appearance none, chevron SVG inline (12×8, stroke #2B2B2B) via background-image, right 16px center.

1. Nome (required, maxlength 120)
2. WhatsApp (required, tel) — máscara `(21) 99999-9999`, aceita 10–11 dígitos, remove prefixo 55; erro inline "#D4472A .82rem 600": "Digite um WhatsApp válido com DDD."
3. E-mail (opcional)
4. Município (required) — dropdown com os 92 municípios do RJ + placeholder "Selecione seu município"
5. Bairro — **só aparece se Município = "Rio de Janeiro"** (required quando visível); dropdown com ~160 bairros da capital
6. Endereço para entrega (opcional, maxlength 300) — placeholder "Rua, número e referência"
7. Fieldset "Qual material você quer? *" — borda 2px #EFD98B radius 18px; checkboxes 20px accent #D4472A: Adesivo, Bandeira, Santinho, Colante de carro, Camisa, Material digital (artes pra redes). Erro: "Escolha pelo menos um material."
8. Observação (opcional, textarea 3 rows, maxlength 500) — placeholder "Quantidades, ponto de retirada, evento…"
9. Consentimento LGPD (checkbox required, 22px accent #D4472A) — "Autorizo a equipe do Pelli a falar comigo pelo WhatsApp e concordo com a Política de Privacidade." (link https://renatopellizzari.com.br/privacidade/)
10. Botão submit — Monument Extended .95rem, letter-spacing 1.5px, uppercase, fundo #829255 (hover #6f7d47), texto #FEFCF3, radius 999px, min-height 60px, width 100%. Label "Pedir material" / "Enviando…".
11. Microcopy final — .78rem #8a8a80 centralizado: "Material gratuito. A entrega é combinada pelo WhatsApp."

### Estado de sucesso (substitui o card)
Círculo 64px #829255 com check SVG branco; H2 Block "PEDIDO RECEBIDO!" em #D4472A; texto "Valeu, {primeiro nome}! A equipe vai te chamar no WhatsApp pra combinar a entrega do material."; botão-link amarelo #EFB14A radius 999px "ENTRAR NA COMUNIDADE" → https://chat.whatsapp.com/GhcEBOG2gbYBqSLrL5Hl3r. Erro de rede: banner #D4472A "Não consegui enviar agora. Tente de novo."

## Interactions & Behavior
- Máscara de telefone em tempo real (função `mask` na classe Component).
- Bairro condicional ao município (estado `municipio`).
- Validações antes do envio: telefone 10–11 dígitos; ≥1 material.
- Envio: POST JSON para `https://puihfdsshfpianxbjneg.supabase.co/functions/v1/pedir-material` com headers `apikey` e `Authorization: Bearer <chave publishable>` (a função tem verify_jwt ativo). Chave publishable atual: `sb_publishable_wOd0D1ghQK35MpXXIpiPxQ_pS_3J-lO`.
- Payload: { nome, telefone (só dígitos), email, municipio, bairro, endereco, materiais: string[], observacao, origem: 'lp-pedir-material', website: '' } — `website` é honeypot, deve ir vazio.
- Sucesso: troca card por confirmação + scroll suave ao topo.

## Backend (já existe — projeto Supabase "Devolver", id puihfdsshfpianxbjneg)
- Tabela `public.pedidos_material`: id uuid PK, created_at timestamptz, nome text, telefone text, email text, municipio text, bairro text, endereco text, materiais jsonb, observacao text, origem text, email_enviado boolean. RLS ativa sem policies públicas (inserção só pela função com service role).
- Edge Function `pedir-material` (Deno): valida, insere, e envia email de notificação via Gmail SMTP (denomailer, smtp.gmail.com:465) usando secrets `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `NOTIFY_TO` — ainda não configurados; sem eles o pedido salva e `email_enviado` fica false. Novos campos exigem ALTER TABLE + atualização da função (validação, insert e corpo do email).

## Design Tokens
- Cores: creme #FEFCF3 · verde-petróleo #2D5659 · vermelho #D4472A · oliva #829255 (hover #6f7d47) · amarelo #EFB14A · campo #EFD98B · texto #2B2B2B · texto secundário #5a5a50 · texto suave #8a8a80 · placeholder #8a7a3f · branco #FFFFFF
- Tipografia: Block Berthold (títulos, uppercase) · Monument Extended (botões/badges, tracking 1.5–2px) · Poppins Medium/Bold (corpo) · Shelton e BRAKED (lockup da marca, não usados nesta LP)
- Radius: card 24px · inputs 14px · fieldset 18px · botões 999px · imagens 16px
- Sombra do card: 0 16px 38px rgba(45,86,89,.18)

## Assets (incluídos na pasta)
- `assets/logo-lockup.png` — lockup da campanha (fundo branco recortado)
- `assets/pelli-mosaico.png` — foto do candidato sobre mosaico
- `img/rabisco.png`, `img/faisca.png` — grafismos da identidade
- `assets/fonts/` — Shelton.otf, BRAKED.otf, MonumentExtended-Regular.otf, blockberthold.otf, Poppins-Medium.ttf, Poppins-Bold.ttf

## Files
- `LP Pedir Material.dc.html` — protótipo completo (template + lógica)
- `lp-pedir-material-standalone.html` — versão empacotada num único arquivo, abre direto no navegador
