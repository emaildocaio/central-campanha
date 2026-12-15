# Design System — Pré-Campanha Pellizzari

Sistema de design oficial para **sites e landing pages** da pré-campanha de Renato
Pellizzari (pré-candidato a Deputado Estadual / RJ). Deriva 100% da identidade
visual aprovada em `Identidade Visual Pré Campanha/`.

> Este sistema é para as peças **externas** (landing pages, hotsites, formulários
> de captação). O painel interno `central-campanha` tem seu próprio tema quente
> em `src/app/globals.css` e permanece independente — os dois compartilham o mesmo
> DNA de marca, mas têm finalidades diferentes.

---

## 1. Fundamentos da marca

A identidade é **quente, popular e otimista** — energia de cartaz de campanha /
serigrafia, não de política corporativa azul. Três princípios:

1. **Calor acima de tudo.** Fundo creme, tinta marrom, laranja como pulso de energia.
   Nunca use branco puro nem cinza neutro como base — descaracteriza a marca.
2. **Robustez amigável.** Tipografia arredondada e encorpada, cantos generosos,
   elementos levemente inclinados. Firme, mas acessível.
3. **O sol (sunburst) é a assinatura.** O selo estrelado com textura é o elemento
   gráfico recorrente — use com parcimônia, como carimbo/destaque, não como padrão
   de fundo.

---

## 2. Cores

| Token        | Hex       | Papel                                             |
|--------------|-----------|---------------------------------------------------|
| **Laranja**  | `#FF6B2D` | Primária. CTAs, links, destaques de ação.         |
| **Marrom**   | `#4C241A` | Tinta. Texto, fundos escuros, contraste.          |
| **Amarelo**  | `#FAC730` | Secundária. Realces, selos, sunburst.             |
| **Creme**    | `#F8E8C5` | Papel. Fundo padrão das páginas.                  |

Cada cor é estendida numa escala `50→900` em [`pellizzari-tokens.css`](./pellizzari-tokens.css).
Regras de contraste (WCAG AA):

- **Texto sobre creme:** use `marrom-700` (tinta). Laranja só a partir de `700`
  (`#C6430F`) passa AA para texto pequeno; para texto laranja menor, prefira o 700.
- **Texto sobre laranja/marrom:** use `creme-300` ou branco-creme (`creme-100`).
- **Amarelo é fundo, não texto.** Para "texto amarelo" legível sobre creme, use
  `amarelo-600` (`#CE9810`).
- **Cores semânticas** (`sucesso #2F8F57`, `atenção #E08A1E`, `erro #C6402B`) são
  **separadas** do acento de marca — nunca use laranja para significar "sucesso".

---

## 3. Tipografia

As **fontes oficiais já estão auto-hospedadas** em `design-system/fonts/` (woff2,
subset Latin + acentos PT-BR) e declaradas em `design-system/fonts.css`. Cada uma
mantém um fallback livre por segurança.

| Papel      | Fonte oficial          | Arquivo                        | Licença | Fallback  |
|------------|------------------------|--------------------------------|---------|-----------|
| Display    | **Intro Rust**         | `IntroRust-Display.woff2` (149KB) | livre¹ | Fredoka   |
| Display UI | *Intro Head* (alt. leve)| `IntroHead-Regular.woff2` (24KB) | livre¹ | Fredoka   |
| Corpo/UI   | **Aileron** (400/600/700/800) | `Aileron-*.woff2` (~9KB cada) | gratuita | Mulish   |
| Assinatura | **TT Backwards Script**| `TTBackwardsScript-Bold.woff2` (28KB) | ⚠ **trial²** | Pacifico |

¹ Fontfabric — EULA "Free Font License" incluída em `Identidade Visual Pré Campanha/introrust/`.
² Arquivos **trial** da TypeType. **Licencie antes de publicar** ou mantenha o fallback
Pacifico. Como o uso do script é raro (uma palavra/frase por peça), isso não bloqueia nada.

> **Intro Rust** é a fonte do **logotipo** — a versão texturizada ("Base 2 Line").
> Use-a em tamanhos grandes (hero, títulos). Para títulos menores de UI, `Intro Head`
> (via `--pz-font-display-ui`) é mais limpa e leve.

### Como carregar

**Qualquer bundler (Vite, etc.) ou CSS puro** — basta importar o `fonts.css`:

```css
@import "../design-system/fonts.css";        /* @font-face auto-hospedado */
@import "tailwindcss";
@import "../design-system/pellizzari-tokens.css";
```

**Next.js** — copie `design-system/fonts/*.woff2` para `public/fonts/` e use
`next/font/local` (recomendado, com `variable`), OU importe o `fonts.css` num CSS
global desde que o bundler resolva os `url()` relativos. Os tokens já colocam as
fontes oficiais como **primeiro** nome do stack.

### Escala
`eyebrow 12px` · `xs 12` · `sm 14` · `base 16` · `lead 20` · `h3 22` · `h2 28` ·
`h1 36` · `display-lg 44` · `display-xl 56` · `display-2xl 72`.

- Títulos display: peso **800**, `line-height 1.05`, `text-wrap: balance`.
- Corpo: peso 400, `line-height 1.6`, coluna de leitura ~65 caracteres (`--pz-container-narrow: 760px`).
- Eyebrows/rótulos: MAIÚSCULAS, `letter-spacing 0.12em`.

---

## 4. O sunburst (elemento-assinatura)

Selo estrelado (~16 pontas) com textura de serigrafia. Disponível em laranja e
amarelo. **Use as versões com fundo transparente** em `design-system/assets/`
(exports oficiais transparentes, otimizados para web):

| Asset (`design-system/assets/`)          | Uso                                  |
|------------------------------------------|--------------------------------------|
| `logo-principal.png`                     | Logo (laranja+marrom) sobre fundos claros/creme. |
| `logo-creme.png`                         | Logo (creme) sobre fundos escuros/marrom. |
| `sunburst-laranja.png`                   | Selo de destaque.                    |
| `sunburst-amarelo.png`                   | Selo de destaque (sol).              |

**Faça:** usar como carimbo de destaque ("NOVO", "40", data), atrás de um número
ou selo curto, girado 5–12°.
**Não faça:** repetir como textura de fundo, distorcer as proporções, recolorir
fora da paleta, encher de texto longo.

---

## 5. Colagem & halftone (camada de campanha)

A marca ganhou uma **camada de colagem estilo cartaz / jornal retrô**: recortes em
**meio-tono (halftone)** com borda de papel, fundos newsprint e marcas desenhadas
à mão. É o que dá a energia de rua nas peças de redes e nos banners.

CSS reutilizável em [`pz-collage.css`](./pz-collage.css). Assets em `assets/`:

| Pasta        | Elementos                                                        |
|--------------|------------------------------------------------------------------|
| `retratos/`  | `pelli-foto.jpg` (fonte) + **recortes oficiais** (`pelli-rosto`, `pelli-busto`, `pelli-busto-amarelo`, `pelli-rosto-espiral`, `pelli-busto-alt`, `pelli-corpo-microfone`) + 3 halftones antigos. Os recortes oficiais **já têm borda de papel** — não reaplique `.pz-cutout`. |
| `colagem/`   | props: `megafone.png`, `mao-marcador.png`, `boca-fragmento.png` (fala, com respingos), `figura-halftone.png` (silhueta clara — para **fundos escuros/marrom**), `punho.png` (punho cerrado, foto colorida — símbolo de direitos/justiça social). |
| `marcas/`    | `seta-laranja`, `aspas-marrom`, `sparkle-amarelo`, `sublinhado-laranja`, `tracos-amarelo`, `tag-tracejada`. |
| `referencia/`| `banners-exemplo.jpg` (3 banners prontos) + `tratamentos-retrato.jpg` (guia dos 4 tratamentos de retrato). |

> **Fontes originais (reorganizadas):** os arquivos-mestre da identidade agora vivem
> em duas pastas dentro de `Identidade Visual Pré Campanha/`:
> - **`Logo/`** — os 2 logotipos oficiais (creme p/ fundo escuro; principal laranja/marrom p/ fundo claro).
> - **`Elementos/`** — todos os elementos de colagem: os 6 recortes do candidato,
>   mão, megafone, boca, figura, punho e os 2 sunbursts.
>
> O `design-system/assets/` é a **cópia de trabalho otimizada** (web) desses originais.
> Ao adicionar um elemento novo, coloque o master em `Elementos/` e gere a versão
> otimizada em `assets/` (ver os scripts sharp usados no histórico).

**Os 4 tratamentos de retrato** (ver `referencia/tratamentos-retrato.jpg`):
1. Halftone P&B sobre textura de jornal.
2. Duotone (camisa laranja) + marcas de "grito" amarelas.
3. Halftone com respingos laranja.
4. Alto contraste + espiral amarela + recorte de jornal.

**Como montar um banner** (padrão dos 3 exemplos): fundo em cor de marca (marrom /
laranja / creme) ou `.pz-newsprint` → recorte do candidato com `.pz-cutout` (borda de
papel) → título em Intro Rust → 1 prop halftone (megafone/mão) → 1–2 marcas (squiggle,
sparkle) → logo. Classes: `.pz-collage`, `.pz-cutout`, `.pz-bw`/`.pz-duotone`,
`.pz-newsprint`, `.pz-underline`, `.pz-mark`.

**Posts de Instagram:** a especificação de como as publicações (carrosséis, posts,
stories) devem parecer — formatos, fundos, tipografia, templates — está em
[`posts-instagram.md`](./posts-instagram.md), derivada dos exemplos reais em
`Identidade Visual Pré Campanha/exemplos IG/`.

**Faça:** halftone sempre em P&B ou duotone laranja; borda de papel em todo recorte;
marcas com moderação (2–3 por peça). **Não faça:** halftone colorido cheio; recorte sem
borda; poluir com marcas demais. A paleta continua laranja/amarelo/marrom/creme — o
verde que aparece num fragmento experimental **não** entra no sistema.

---

## 6. Componentes

Especificações em `pellizzari-tokens.css`. Padrões-chave:

- **Botão primário:** fundo `laranja-500`, texto `creme-100`, `radius-pill`,
  peso 700, hover `laranja-600`. Variante "sticker" com `shadow-sticker` (deslocamento
  sólido marrom) para CTAs de alto impacto.
- **Botão secundário:** contorno `marrom-700` 2px, texto marrom, fundo transparente.
- **Chip/tag:** `radius-pill`, fundo `amarelo-200`/`creme-200`, texto marrom, `sm`.
- **Cartão:** fundo `surface`, borda `line` 1px, `radius-lg`, `shadow-md` no hover.
- **Banda de CTA:** seção `marrom-900` ou `laranja-500` de largura total, com sunburst.
- **Foco:** anel `3px laranja` com offset 2px — sempre visível (acessibilidade).

Raios: `sm 8 · md 12 · lg 18 · xl 28 · pill 999`. Cantos generosos reforçam a marca.

---

## 7. Voz e tom

Guia completo em **[`voz-e-conteudo.md`](./voz-e-conteudo.md)** — derivado dos
documentos estratégicos da campanha (personas, plano de comunicação, WhatsApp, BSC).

Essência: **"O Professor"** — professor de História há 20 anos e gestor (Planetário,
R$ 30 mi). Posicionamento: *"já provei que entrego; falta a cadeira"*. Voz-base
didática: **dado → causa → solução concreta**, 1 problema + 1 solução por peça,
primeira pessoa, sem jargão. Direta, calorosa, ativa.

- **4 personas** (mesma marca, 4 vozes): Professor-Gestor (tronco), Cultura,
  Construtor, Defensor — diferenciadas por eixo/mensagem, **sempre na paleta da marca**.
- **Mix:** 40% Educação · 25% Problemas do RJ · 20% Cultura · 15% Vida pessoal.
- **4 fases / CTAs:** Pré ("siga/participe", nunca "vote") → Lançamento ("conheça +
  40004") → Conversão ("Vote 40004") → GOTV ("hoje é dia").
- **⚖️ Guardrails TSE/LGPD:** sem pedir voto antes de 16/08; boca de urna é crime no
  dia; disparo só por API oficial com opt-out. Validar peças sensíveis com o Jurídico.

---

## 8. Como usar em um projeto novo

```css
/* app/globals.css */
@import "../design-system/fonts.css";          /* @font-face das fontes de marca */
@import "tailwindcss";
@import "../design-system/pellizzari-tokens.css";
@import "../design-system/pz-collage.css";      /* opcional: camada de colagem */
```

```html
<button class="rounded-pill bg-laranja px-6 py-3 font-display font-extrabold text-creme-100 shadow-sticker">
  Quero participar
</button>
```

Sem Tailwind? Os tokens também existem como variáveis `--pz-*` em `:root`:

```css
.botao { background: var(--pz-laranja); color: var(--pz-creme-100); border-radius: var(--pz-radius-pill); }
```

O **style guide visual navegável** (link do Artifact, compartilhado no chat)
mostra todos os tokens, escalas e componentes renderizados ao vivo.
