# Timberline · reel do novo site · tabela de cues de som

> 30,0 s · 120 BPM · batida 0,5 s · compasso 2 s · 60 fps (fotograma = t × 60). Sem voz-off.
> Tom: Ré maior. Piano de feltro, guitarra limpa (Karplus-Strong), pads quentes de triângulo, baixo redondo e uma pulsação discreta (bombo de feltro, escova e shaker).
> Implementação: `design/timberline/timberline-audio.js` → `window.makeAudio(ctx, dest, T0, from)` + `window.TL_renderAudio()` (master −14 LUFS, ≤ −1,5 dBTP).
> **Tempos dos SFX:** vêm de `window.SFX_CUES` do vídeo, com os nomes reconhecidos por palavra-chave. Os tipos que o vídeo não marca usam o tempo do plano. A música fica sempre na grelha.
> **Nível:** RMS de 100 ms no master final (dBFS), medido no render de teste. Entre parênteses, a música no mesmo instante.
> **Regras:**
> - Há só 3 sons-assinatura: **toque**, **encaixe de madeira** e **rolo na fita**.
> - Os whooshes ficam só para o **recuo** (1,5 s) e para a **entrada no ecrã** (7,0 s).
> - Há 3 impactos graves suaves: o corpo do encaixe a 7,0, o florescer a 18,0 e a nota final a 27,0.
> - Os sons repetidos variam ±2–4 % de pitch e de ganho, com hash fixo.

## Música (estrutura)

| Tempo | Secção | O que soa | Nível |
|---|---|---|---|
| 0,0–0,5 | Silêncio | Nada. | — |
| 0,5–3,0 | **Intro filtrada** | Drone de Ré (passa-baixo a 380 Hz) a nascer. Piano invertido (Ré4/Lá4) incha de 1,7 até 3,0. Filtro global a 420 → 700 Hz. | −35 → −24 |
| 3,0 | **1.º acorde** (momento de marca) | Filtro abre de 700 para 3200 Hz num salto. Piano Dmaj9 arpejado, pad e baixo Ré2. | −10,5 |
| 3,0–7,0 | Abertura | Dmaj9 → Gmaj9 (a 5,0). Melodia de piano esparsa (Mi5 · Fá#5 · Lá5 · Fá#5). O filtro sobe até 6500 Hz. | −10,5 |
| 7,0 | **Entra a pulsação** | Filtro totalmente aberto. Bombo de feltro em 1 e 3, escova em 2 e 4, shaker em contratempo, baixo em colcheias, guitarra em arpejo de colcheias com delay ping-pong de 0,375 s. | −13,5 |
| 7,0–14,5 | Estrutura · isolamento | Bm11 → Gmaj9 → D/F# → A6sus. | −13,5 |
| 14,5–18,0 | **A música baixa** (selagem) | Pulsação sai. **−7 dB e passa-baixo a 1300 Hz.** Em9 → A9sus sustentados, piano suave. Prato e piano invertidos a inchar até 18,0. | −23 |
| 18,0 | **A música abre** (sala) | Filtro abre até 20 kHz. Dmaj9 largo (com Ré2 no piano), pad com brilho em oitava alta. É o ponto mais alto da mistura. | −8,5 |
| 18,0–20,0 | A sala respira | Sem pulsação, só o acorde, duas notas de piano e o ambiente. | −11 |
| 20,0–26,5 | Galeria e CTA | A pulsação volta a 95 %. F#m7 → Gmaj9 → Em9 → A9sus, com a melodia de piano. A música desce −0,9 dB de 22 a 26 para os acentos. | −13,5 |
| 26,5–27,0 | Vazio | A música solta-se e fica só o ambiente. | −34 |
| 27,0–30,0 | Cauda | Pad de Ré muito suave (passa-baixo a 900 Hz) e cauda de sala. Fade de 30 ms no último fotograma. | −30 → −40 |

## SFX

| Tempo (vídeo · plano) | Evento visual | Som | Nível |
|---|---|---|---|
| 0,50 · `toque_madeira` | Luz rasante na aresta do montante; entra o título | **Toque seco de madeira:** contacto, 4 modos inarmónicos curtos de tábua (380 Hz) e corpo grave. Sala pequena, quase seco. | −21 (silêncio) |
| 1,50 · `whoosh_recuo` | Início do recuo contínuo (parede → telemóvel) | **Whoosh curto (0,85 s):** 2 camadas de ruído rosa a descer de 2,6 k para 0,5 k, com pan a divergir do centro para ±0,5. O ar "abre" com o recuo. | −23,5 (−29) |
| 3,00 · `acorde_1` | O site real aparece | Só música (1.º acorde). Este cue não dispara SFX. | — |
| 5,00 · `toque_ecra` | Toque no cartão "Estrutura" | **TOQUE (assinatura 1):** ponta do dedo no vidro, "tock" tátil de 300 → 170 Hz, nota curta afinada Ré6 e háptico a 90 Hz. | −17 (−10,5) |
| 6,45–7,00 · plano `ecra` | Push-in no ecrã | **Whoosh de entrada:** cresce 0,55 s, de 420 Hz para 3,2 kHz, e converge de ±0,5 para o centro. Fecha no encaixe. | −14 (−10,5) |
| 7,00 · `encaixe_madeira` | Estrutura Wood Frame | **ENCAIXE (assinatura 2):** deslize de 50 ms, clack de madeira a 520 Hz, micro-ressalto a +38 ms e corpo grave de 110 → 52 Hz (**impacto #1**). Coincide com a entrada da pulsação. | −14 (−10,5) |
| 9,50 · `corte_contraventamento` | Corte de filme na batida | Encaixe pequeno ao fundo (montante): mais sala e pan −0,45. No plano (sem `SFX_CUES`) soa a 8,5, 9,5 e 10,5; com cues do vídeo só soa onde o vídeo marca. | −25,5 (−12,5) |
| 11,00 → 14,50 · `fibras_ar_inicio/fim` | Travelling: a lã de rocha enche os vãos | **Fibras:** grãos finos de 3–8 kHz (34/s), em envelope sinusoidal, com pan L→R a seguir o travelling, mais uma cama de roçar. | −30 (−13,5) |
| 11,40 → ~14,1 · plano `ar` | (o mesmo travelling) | **Passagem de ar discreta:** banda rosa de 500 → 1250 → 700 Hz, pan −0,7 → +0,7. | (incluído acima) |
| 14,50 · `membrana` | A membrana estende-se (14,5–15,3) | Folha macia a desenrolar: banda de 1,1–2,3 kHz e 14 estalidos finos, com pan −0,3 → +0,3. Não é um whoosh. | −29 (−17) |
| 15,00 → 17,00 · `rolo_fita_inicio/fim` | O rolo pressiona a fita na junta | **ROLO NA FITA (assinatura 3), em primeiro plano:** pressão (baque mole e o adesivo a agarrar); rolar em banda média com modulação de rotação de 0,5 a 7,5 Hz a seguir a velocidade; ronco grave; grão da fita; micro-crepitar do adesivo proporcional à velocidade; "stick" (tsk curto) a cada ~0,4 s; ao levantar, a fita descola e dá um clique. | −14 (−23) |
| 17,65 · `veio_de_luz` | Lâmina dourada cruza o ecrã | Brilho agudo estreito (6–9 kHz, Q 3) L→R com 2 parciais (Ré7 e Lá7) em sala. Não é um whoosh. | −29 (−12) |
| 18,00 · `abertura_musica` | Match cut fita → sala | **Florescer grave** (Ré2, ataque de 40 ms, **impacto #2**). Entra o **ambiente exterior**: vento em 2 bandas L/R com rajadas por hash, folhas e 7 pássaros discretos (18,7 · 19,6 · 20,9 · 21,4 · 24,8 · 28,3 · 29,1). O vento desce para 50 % de 22,6 a 26,5 e volta a 80 % na cauda. | −16 · vento −26 · pássaros −24 (−8,5 → −11) |
| 22,00 · `whoosh_telemovel` | O telemóvel volta a entrar | **Assentar** discreto: baque de feltro de 120 → 78 Hz e ar grave curto. Pela regra, aqui não há whoosh. | −25,5 (−13,5) |
| 23,00 · `acento_swipe_1` | Galeria: swipe 1 | **Swipe** curto e seco, 1,5 → 4,2 kHz, pan +0,55 → −0,55 (a galeria avança). | −24 (−14,5) |
| 24,00 · `acento_swipe_2` | Galeria: swipe 2 | Swipe com pitch ligeiramente diferente e pan +0,45 → −0,45. | −24 (−12,5) |
| (25,00 · plano `toque`) | Botão "Falar Connosco" | **TOQUE** (2.º, nota Mi6). **Só soa se o vídeo o marcar** com um cue `toque_…`. O vídeo atual não tem toque no botão. | −16,5 |
| 26,00 · `whoosh_fecho` | O telemóvel recua para o lado do selo | **Assentar** (variante com pan −0,2). Sem whoosh. | −28 (−11) |
| 27,00 · `nota_final` | URL + linha dourada | **Nota final curta:** piano de Ré (Ré3 · Lá3 · Fá#4 · Ré5) arpejado e abafado aos 0,9 s, harmónico de guitarra Ré6 com cauda de 2,4 s, brilho da linha dourada L→R e florescer em Ré2 (**impacto #3**). A cauda de sala e o vento vão até ao fim; o vento faz fade de 29,0 a 29,95. | −14,5 → −24 (cauda) |

## Mapa nome do cue → som
Palavras-chave sem acentos, por esta ordem (ver `classify()`):

| Palavra-chave no nome | Som |
|---|---|
| `encaix` | encaixe |
| `montante` / `contravent` / `corte` | montante |
| `madeira` / `knock` | madeira |
| `recuo` | whoosh do recuo |
| `toque` / `tap` / `botao` | toque |
| `swipe` | swipe |
| `telemovel` / `fecho` | assentar |
| `ecra` / `push` | whoosh de entrada |
| `whoosh` sem outra pista | recuo se t < 4; ecrã se t < 9; senão assentar |
| `membrana` | membrana |
| `fibra` | fibras (`…fim` = fim) |
| `rolo` / `fita` | rolo (`…fim` = fim) |
| `luz` / `veio` | brilho |
| `exterior` / `sala` / `abertura` | ambiente + florescer |
| `final` / `nota` / `url` | nota final |
| `acorde` / `musica` | nada (a música está na grelha) |

## Masterização (`TL_renderAudio`)
- Cadeia de render: HPF 30 Hz → compressor 2,5:1 → limitador −8 dB → tanh, com headroom de ~−3,5 dBFS de pico.
- Depois do render:
  - K-weighting BS.1770 com gating;
  - ganho até −14,0 LUFS;
  - limitador de true peak (sobreamostragem 4×, lookahead de 5 ms, release de 120 ms, teto −1,5 dBTP);
  - WAV de 24 bits a 48 kHz.
