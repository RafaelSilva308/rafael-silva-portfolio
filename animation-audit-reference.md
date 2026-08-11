# Auditoria de Animações — portfolio-2026-theta-steel.vercel.app

> Referência para futura implementação de animações no meu portfólio. Levantamento feito via Chrome (claude-in-chrome), navegando pelas 4 páginas do site de referência, simulando scroll e inspecionando `getComputedStyle` / `getBoundingClientRect` / `document.getAnimations()` via JS injetado, além de grep nos chunks JS reais (fetch + regex) para identificar libs usadas. Nenhum código foi copiado — só comportamento visual e timing.
>
> Data da auditoria: 2026-08-10

## Metodologia

- GSAP não usa a Web Animations API (anima via rAF/inline styles), então `document.getAnimations()` só captura CSS transitions/animations puras. Para GSAP, a evidência vem de:
  - presença do chunk JS + string literal `gsap`/`ScrollTrigger`
  - assinatura inline `translate:none;rotate:none;scale:none;transform:...` em elementos animados
- Duração/delay/easing exatos de tweens GSAP **não são extraíveis** via computed style (só CSS transitions/animations puras expõem isso via WAAPI).

## Achado transversal (vale para as 4 páginas)

| Lib | Confiança | Evidência |
|---|---|---|
| **GSAP + ScrollTrigger** | Alta | String literal `gsap`/`ScrollTrigger` nos chunks `c15bf2b0-*.js` (52KB) e `498-*.js` (19KB), carregados em `/`, `/about`, `/projects`, `/contact`. Assinatura inline `translate:none;rotate:none;scale:none;transform:...` repetida em vários elementos animados. |
| **Framer Motion** | Alta (ausência) | Zero matches para `framer-motion`/`motion/react` em 6+ chunks (page-specific + compartilhados). Nenhum atributo `data-framer-*` no DOM. |
| **Lenis** | Alta (ausência) | Zero matches para `lenis`/`Lenis`. Sem `.lenis`/`[data-lenis]`. Scroll é nativo do browser. |
| **GSAP Draggable plugin** | Baixa (provável ausência) | String `Draggable` não encontrada em nenhum chunk grepado — a interação de arrastar os "stickers" da página Contact provavelmente usa handlers de ponteiro customizados, não o plugin GSAP Draggable. |
| **CSS puro/Tailwind** | Alta | Usado para marquee, `animate-pulse`, transições de hover (nav pill), confirmado via `document.getAnimations()` (WAAPI real). |

### Bug/comportamento notável (Projects, About, Contact)

Logo após `navigate`, seções ficam presas em `opacity:0` / `transform: translateY(-20px)` — a página renderiza literalmente em branco até o primeiro evento de scroll. Reproduzido de forma consistente nas 3 páginas com scroll (rect do elemento e opacity confirmados via JS antes/depois, ex: opacity passando de `0` → `0.23` → `0.52` → `1` em polls sucessivos após o primeiro scroll). É a assinatura clássica de **GSAP ScrollTrigger recalculando posições de trigger só após o primeiro scroll/resize** — não acontece na Home porque ela é single-screen (`scrollHeight === innerHeight`, sem ScrollTrigger).

**Risco de UX a evitar na implementação própria:** se for replicar reveal scroll-triggered com GSAP ScrollTrigger, chamar `ScrollTrigger.refresh()` explicitamente após o mount / usar `ScrollTrigger.create({ ..., once: true })` com fallback de estado inicial visível, para não deixar a página em branco até o usuário rolar. (Na implementação final usei IntersectionObserver puro, que não sofre desse bug.)

---

## Página Home (`/`)

Tela única, sem scroll (`scrollHeight === innerHeight`). Todas as animações são page-load ou contínuas/hover.

### Nav pill (Home/About/Projects/Contact)
- **Tipo:** hover microinteraction (escala/realce do item ativo)
- **Trigger:** hover
- **Timing:** container 700ms, cada link 500ms; **easing `cubic-bezier(0.175, 0.885, 0.32, 2.2)`** (overshoot/back-ease, bem pronunciado)
- **Lib:** CSS transitions puras — confirmado via `document.getAnimations()`

### Wordmark 3D "portfolio" + grade wireframe + glow
- **Tipo:** parallax 3D reagindo ao cursor
- **Trigger:** movimento do mouse
- **Lib:** GSAP, confiança média-alta

### Ícone estrela/sparkle
- **Tipo:** pulse (escala/opacidade), loop infinito
- **Timing:** `2s cubic-bezier(0.4, 0, 0.6, 1) infinite`
- **Lib:** CSS puro, confiança alta

### Texto rotativo "I'M BORN TO ___" (typewriter)
- **Tipo:** reveal de texto — digita/apaga caractere a caractere com cursor piscante
- **Timing:** ~150–250ms por caractere (observado)
- **Lib:** confiança média de JS vanilla custom

### Marquee inferior
- **Tipo:** slide horizontal contínuo, `30s linear infinite`
- **Lib:** CSS puro, confiança alta

---

## Página About (`/about`)

Label "ABOUT" + headline "NAND KISHORE" + 4 cards. Sem footer separado.

### Curtain/shutter wipe de transição de página
- 6 painéis cobrindo a tela, saem deslizando para cima em ~430–660ms pós-load
- **Lib:** GSAP, confiança alta

### Label/headline/cards
- **Tipo:** fade-in + leve slide
- **Lib:** GSAP, confiança alta

### Bug do "opacity:0 até o primeiro scroll" reproduzido também nesta página.

---

## Página Projects (`/projects`)

10 cards ("01"–"10"), sem footer separado.

### Curtain/shutter wipe — mesmo padrão do About
### Label "PROJECTS" — fade-in + slide vertical, scroll-triggered, reproduz o bug de opacity:0
### Cards de projeto (01–10)
- Fade-in análogo ao label; hover: `scale-105` via CSS puro
- Gradiente mesh decorativo colorido (CSS puro, não é imagem)

---

## Página Contact (`/contact`)

Sem `<form>`/`<input>` — contato via "stickers" arrastáveis.

### Curtain/shutter wipe — mesmo padrão
### Label "contact" + marquee "CONTACT ✦" gigante — fade-in scroll-triggered, mesmo bug
### Headline + subtítulo + copyright — fade-in + slide, mesmo bug
### Stickers arrastáveis ("DRAG ME" circular + badge pequeno)
- `div.cursor-grab`, `w-28 h-28 rounded-full`, texto em curva via SVG `textPath`
- Drag via handlers de ponteiro customizados (não é o plugin GSAP Draggable)

---

## Resumo de decisão

| Página | Curtain wipe | Fade/slide scroll-triggered | Hover/contínuas | Bug opacity:0 pré-scroll |
|---|---|---|---|---|
| Home | — | — | pulse, marquee, typewriter, parallax cursor, nav hover | Não se aplica |
| About | ✓ | ✓ (label, headline, cards) | nav hover | ✓ |
| Projects | ✓ | ✓ (label, 10 cards) | nav hover, card hover scale | ✓ |
| Contact | ✓ | ✓ (label, headline/subtítulo/copyright) | nav hover, sticker drag | ✓ |

## Status de implementação

Implementado no portfólio (mesclando com uma segunda sessão que trabalhou em paralelo direto no `rafael-silva-portfolio`):

- Cortina de abertura ao carregar a página (`IntroCurtain`)
- Texto de cargo digitado letra a letra (`RoleRotator`, reescrito para typewriter)
- Parallax de mouse no brilho do hero (`useParallax`)
- Badge "Disponível para novos projetos" com pulse
- Marquee de stack (já existente na versão mesclada, mais vivo que a proposta original)
- Reveal ao rolar em todas as seções (`Reveal`/`useReveal`, já existente na versão mesclada)
- Hover elástico no menu e escala nos cards (já existente na versão mesclada)
- Sticker arrastável no Contato (`DragSticker`)
- Contador animado nas estatísticas do Hero (`useCountUp`)
- Correções de responsividade mobile (breakpoint 480px, `overflow-x: hidden`)
