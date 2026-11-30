# Timberline — Brand kit

> **Construção Wood Frame.** timberline.pt
> Versão 1 · 30 nov 2026 · Fonte de verdade para o reel de lançamento (`briefing/09-timberline-reel.md`), redes e banners. Dados técnicos em `brand.json`; folha visual em `folha-identidade.png`.
> Cores medidas no site real (variáveis `--tl-*` lidas com `getComputedStyle` em Chromium) e no PNG do logótipo (canvas). Tudo o que está marcado **a confirmar** é valor de trabalho, não oficial.

**Em uma frase:** engenharia com alma de madeira. Noite quente, vidro escuro, dourado contido e luz de fim de tarde. O dourado é a luz que entra, não a parede.

---

## 1. Essência

| | |
|---|---|
| Assinatura | **Construção Wood Frame** |
| Linha do site | **Construímos hoje os lares de amanhã.** |
| Ideia do reel | «Entre na casa antes de ela existir.» (guião do cliente) |
| Setor | Moradias em Wood Frame: projeto à medida, chave na mão, estruturas em madeira |
| Público | Famílias e particulares que querem construir moradia própria (**a confirmar**) |
| Posição | "A Timberline não constrói casas de madeira. Constrói estruturas de engenharia com a alma da madeira." |
| Voz | "Nós", coletivo; trata o cliente por "consigo" / "a sua casa" |

---

## 2. Paleta

### Cores de marca (exatas, do CSS do site)

| Token | HEX | Origem | Papel |
|---|---|---|---|
| `tl-gold-1` · **primária** Dourado Timberline | **#C9A24B** | `--tl-gold-1` | Início do gradiente, filetes, contornos de vidro, ícones |
| `tl-gold-2` · **acento** Dourado Luz | **#E8C468** | `--tl-gold-2` | Kickers, etiquetas técnicas, visto ✓, palavra-chave |
| `tl-gold-gradient` | 120°, #C9A24B → #E8C468 | `--tl-gold-gradient` | Barras, selos, lâmina do Veio de Luz |
| `tl-bg` · **fundo escuro** Noite Quente | **#0B0A08** | `--tl-bg`, body | Fundo principal; texto do CTA |
| `tl-bg-raised` · Carvão | **#14120E** | `--tl-bg-raised` | Secções e cartões |
| `tl-ink` · **fundo claro / texto** Creme | **#F5F0E4** | `--tl-ink` | Texto sobre escuro; fundo do botão CTA |
| `tl-muted` | **#8A8477** | `--tl-muted` | Texto secundário sobre escuro |
| Texto sobre dourado | #17130A | medido no site | Visto e texto em pastilhas douradas |

**Dourado do logótipo ≠ dourado do site.** A média dos píxeis do selo é **#E2A633** (gradiente interno ≈ #D09020 → #F8C048), mais laranja. Fica só no logótipo; a interface usa #C9A24B / #E8C468.

### Neutros com viés quente

| Token | HEX | Origem | Uso |
|---|---|---|---|
| `creme-72` | #B3B0A6 | creme a 72 % sobre Noite (o site usa alfas 0,72–0,94) | Texto corrido secundário |
| `linha` | #2C2A27 | creme a 14 % | Bordas, divisórias, curvas de nível |
| `superficie-2` | #1E1B15 | derivado, **a confirmar** | Terceiro nível de superfície |
| `texto-apoio-claro` | #5E594F | derivado, **a confirmar** | Texto secundário sobre creme |

**Proporção:** 70 % Noite/Carvão · 20 % creme (texto) · no máximo 8 % dourado. Por cima vai a imagem quente dos filmes.

### Vidro (componente-chave do site)

Fundo `rgba(11,10,8,.38–.62)` + preenchimento `linear-gradient(150deg, creme 14 % → creme 4 % (46 %) → dourado 12 %)` + `backdrop-filter: blur(22px) saturate(165%)` + borda 1 px creme 14 % + sombra `0 24px 60px -26px rgba(0,0,0,.75)` (alfas da sombra interior **a confirmar**).

### Contraste WCAG (luminância relativa)

| Frente → fundo | Rácio | Nível |
|---|---|---|
| Creme → Noite | 17,40:1 | AAA |
| Creme → Carvão | 16,45:1 | AAA |
| Dourado Luz → Noite | 11,81:1 | AAA |
| Dourado Timberline → Noite / Carvão | 8,25 / 7,80:1 | AAA |
| `tl-muted` → Noite / Carvão | 5,32 / 5,03:1 | AA |
| `tl-muted` → #1E1B15 | 4,62:1 | AA (limite) |
| #17130A → Dourado Luz | 11,05:1 | AAA |
| Noite → Creme (CTA) | 17,40:1 | AAA |
| Logo #E2A633 → Noite | 9,17:1 | ok |
| **Logo #E2A633 → Creme** | **1,90:1** | **falha: selo dourado nunca sobre claro** |
| **#C9A24B → Creme** | **2,11:1** | **falha: dourado nunca como texto sobre creme** |
| `tl-muted` → Creme | 3,27:1 | falha para texto normal |

---

## 3. Tipografia

Não há ficheiros locais. Carregar **sempre** pelas CDNs (confirmado em Chromium: Cabinet Grotesk 700/900 carregam):

```html
<link rel="stylesheet" href="https://api.fontshare.com/v2/css?f[]=cabinet-grotesk@700,900&display=swap">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap">
```

| Papel | Família | Pesos | Regras (medidas no site) |
|---|---|---|---|
| **Display** | Cabinet Grotesk (Fontshare) | 700, 900 | Tracking apertado, -0.02 a -0.04em; entrelinha 0,95–1; frase com ponto final. 900 só em palavra-chave ou número |
| **Texto** | Inter Tight (Google, OFL) | 400, 500, 600, 700 | Corpo normal; CTA 600; o título-gancho dos filmes no site é Inter Tight 700 a -0.045em |
| **Etiqueta** | JetBrains Mono (Google, OFL) | 400, 500 | Kicker: 500, MAIÚSCULAS, +0.14em, #E8C468. Etiqueta técnica: 400, MAIÚSCULAS, +0.06 a +0.12em (`CLASSE IV · OSB 3/4`) |

O site pede 800 em alguns h2, mas só carrega 700 e 900. No reel usamos só 700 e 900.

**Hierarquia em vídeo (1080 de largura):** gancho Cabinet 900, 96–120 px, -0.04em · título Cabinet 700, 64–80 px, -0.03em · kicker Mono 500, 24–28 px · etiqueta Mono 400, 22 px · corpo Inter Tight 400/500, 34–40 px · CTA Inter Tight 600, 36 px.

---

## 4. Logótipo: selo dourado

**O que é:** selo circular dourado com uma casa de montantes, ® ao canto, TIMBERLINE em maiúsculas espaçadas, "Construção Wood Frame" e um filete curvo, tudo dentro de um anel fino.
**Ficheiro:** `assets/clientes/timberline/marca/timberline-logo-source.png`, 500×500, fundo transparente, só dourado. **Falta o vetorial**: pedir SVG/AI/PDF ao cliente.

| Regra | Valor |
|---|---|
| Área de proteção | 12 % do diâmetro à volta (60 px no PNG de 500) |
| Tamanho mínimo | **140 px** de diâmetro num ecrã 1080 (abaixo disso "Construção Wood Frame" fica ilegível). A 96 px serve só como selo de canto, nunca como assinatura final |
| Fecho do reel | 360–440 px de diâmetro em 1080×1920 |
| Máximo | 500 px enquanto não houver vetorial |
| Sobre foto | Dentro de um disco de vidro escuro (Noite a 55–62 % + blur), como no cabeçalho do site |

**Versões**
- **Positiva (oficial):** dourado original sobre Noite, Carvão ou foto escurecida.
- **Negativa:** selo a creme #F5F0E4 sobre Noite. Derivada por máscara do PNG, **a confirmar**.
- **Monocromática:** selo a #0B0A08 sobre creme. Derivada, **a confirmar**. É a única forma admissível sobre fundo claro.

**Proibições:** dourado sobre claro; recolorir ou trocar o gradiente; esticar, rodar ou cortar o anel; separar a casa do texto ou recompor TIMBERLINE noutra fonte (não há versão só-símbolo aprovada); retirar o ®; brilhos fortes, biselados ou contornos; ampliar acima de 500 px; pousar sobre zonas de foto movimentadas sem o disco de vidro.

---

## 5. Tom de voz

**Personalidade:** engenheira com alma · serena e confiante · precisa sem jargão gratuito · quente e próxima da família · premium sem ostentação.

| Fazemos | Evitamos |
|---|---|
| Frases curtas e declarativas, com ponto final: *"Cinco camadas, uma só casa."* | "Casas de madeira" ou "pré-fabricadas". O site diz: *"A Timberline não constrói casas de madeira."* |
| Nomear o material e a norma: *Classe IV, OSB 3/4, Euroclasse A1* | Superlativos vazios: "a melhor", "revolucionária" |
| Técnico traduzido em sensação: *"a casa respira"*, *"O silêncio de uma casa bem isolada"* | Números, prazos ou poupanças que o site não dá |
| "Consigo" / "a sua casa" (PT-PT formal) | Tu/você coloquial, PT-BR |
| Contrastar sem nomear concorrentes: *"Onde o mercado standard para, nós continuamos."* | Exclamações e emojis |
| "Nós", o coletivo | Atribuir Euroclasse A1 à fibra de madeira |

**Exemplos reais do site:** "Construímos hoje os lares de amanhã." · "Tudo começa no chão certo." · "Rigor desde a primeira viga." · "Selada contra o tempo." · "Uma pele contínua, sem fissuras." · "O que não se vê, sente-se." · "Três formas de construir consigo." · "Vamos construir a sua casa."

---

## 6. Factos técnicos verificados (para texto em vídeo)

Todos lidos no site em 30 nov 2026.

| Camada | Texto seguro | Etiqueta mono |
|---|---|---|
| Fundação | Laje sobre isolamento XPS e membrana impermeável | `XPS` |
| Estrutura | Casquinha Branca / Abeto (*Picea abies*) lamelado colado, autoclave Classe IV + OSB 3/4 | `CLASSE IV · OSB 3/4` |
| Isolamento | Fibra de madeira + lã de rocha (miolo das paredes, incombustível) | `EUROCLASSE A1` (da lã de rocha) |
| Estanqueidade | Membranas betuminosas por fusão térmica (cobertura) + barreiras de vapor inteligentes | `FUSÃO TÉRMICA` |
| Fachada | ETICS em fibra de madeira, barramento armado em rede de fibra de vidro | `0 PONTES TÉRMICAS` |
| Conforto | VMC de duplo fluxo com recuperação de calor | `AR PURO, FILTRADO` |

- **Serviços:** Moradias Personalizadas · Chave na Mão · Estruturas em Madeira
- **Benefícios:** Sustentabilidade · Eficiência Energética · Durabilidade · Rapidez de Construção
- **CTA:** **Falar Connosco** + timberline.pt. O site tem também "Iniciar Conversa" no topo; para o reel decidiu-se o rótulo do formulário.
- **A confirmar:** "Barreira de vapor selada" no plano de selagem (a fita de juntas não aparece no site).

---

## 7. Assinatura de motion

- **Curva:** `cubic-bezier(0.16, 1, 0.3, 1)` (expo-out), a mesma das animações do site (`tl-rise` 0,8 s, `tl-panel-in` 0,55 s). Nada mais rápido do que 0,3 s.
- **Linguagem:** vidro escuro (blur 22 px, saturação 165 %) sobre imagem quente de fim de tarde. Câmara lenta e contínua (travelling, dolly-in), sem tremidos. As curvas de nível finas a rodar devagar (no site, `tl-rings-turn` de 160 s) servem de textura de fundo.
- **Lettering:** cada palavra sobe 24 px com fade e blur 6 → 0 px, desfasada 60 ms. O kicker mono entra por máscara da esquerda.
- **Grading:** realces âmbar, sombras neutras-quentes (nunca azuladas), contraste suave, grão leve.
- **Transição da marca: Veio de Luz.** Uma lâmina de luz dourada (gradiente 120° #C9A24B → #E8C468, 8–12 % da largura, desfocada) atravessa o ecrã na diagonal, de baixo-esquerda para cima-direita, em 0,7 s, como sol rasante num vidro. À sua passagem o plano seguinte assenta (blur 22 → 0 px, escala 1,04 → 1,00, expo-out). Sincroniza com o Toque de Madeira.
- **Ritmo:** 84 BPM (**a confirmar** com a faixa).

## 8. Assinatura de som

- **Música:** acústico minimal e quente, com piano abafado (felt), guitarra acústica dedilhada e contrabaixo suave. Sem batidas eletrónicas. 84 BPM, **a confirmar**.
- **Som-assinatura, Toque de Madeira:** dois nós dos dedos numa viga de lamelado colado, grave e seco, com cauda curta de sala de madeira (≈ 0,6 s). Toca no Veio de Luz e na entrada do selo.
- **Apoio, sempre por baixo da música:** painel OSB a deslizar, encaixe de montante, roçar de fibra ou lã, membrana a colar.
- **Voz:** PT-PT, médio-grave, calma, sem tom publicitário. Ainda **a confirmar** se há locução.
- **Mistura:** assinatura 3 dB acima da música; final a -14 LUFS para redes.

---

## 9. Regras

1. Não misturar identidades: o material Timberline vai em moldura Timberline e nada do vocabulário ORA entra.
2. O fundo é escuro e quente por defeito. O creme serve para texto, CTA ou um cartão final pontual.
3. Dourado contido: no máximo 8 % da área, nunca em blocos e nunca como texto sobre claro.
4. Só factos do site. Nada de prazos, preços, percentagens ou certificações que o site não diga.
5. Euroclasse A1 é da lã de rocha.
6. CTA: botão creme #F5F0E4 com texto #0B0A08 e cantos retos (radius 0, como no site), rótulo "Falar Connosco".
7. Fontes só via CDN.
8. **A confirmar** quer dizer valor de trabalho, não oficial.
