# Timberline · reel do novo site · v2 "mais animada" · tabela de cues de som

> Plano: `briefing/09-timberline-reel.md` §7. 30,0 s · 120 BPM · batida 0,5 s · compasso 2 s · semicolcheia 0,125 s · 60 fps (fotograma = t × 60). Sem voz-off.
> **Tom:** Ré maior. A identidade quente mantém-se: piano de feltro, guitarra limpa (Karplus-Strong), pads de triângulo e madeira. Agora com groove: bombo, clap + snap, hi-hats leves, baixo com movimento (fundamental, oitava e quinta em semicolcheias sincopadas), arpejo de guitarra com delay ping-pong de colcheia pontuada e stabs de piano no "e" do 2 e do 4. O baixo e os pads têm sidechain leve ao bombo.
> **Implementação:** `design/timberline/timberline-audio.js` → `window.makeAudio(ctx, dest, T0, from)`. O export usa `window.TL_renderAudio()` (−14 LUFS, teto −1,5 dBTP); o HTML já chama `__renderAudio = … TL_renderAudio().b64`.
> **Tempos dos SFX:** vêm de `window.SFX_CUES` do vídeo, por palavra-chave. Os tipos que o vídeo não marca usam o tempo do plano. A música fica na grelha.
> **Nível:**
> - música: loudness momentâneo (LUFS, janela de 400 ms) do master final;
> - SFX: RMS de 100 ms do SFX no master final (dBFS), com a música no mesmo instante entre parênteses.
> **Regras:**
> - Os whooshes ficam só para a **órbita** (1,0) e para o **regresso dos cartões** (20,3).
> - Há 3 impactos graves: a **aterragem** (3,0), a **abertura da sala** (13,0) e a **nota final** (26,0). Os encaixes têm só corpo leve, sem sub.
> - Os sons repetidos variam ±2–4 % de pitch e de ganho, com hash fixo. Os encaixes seguem também um ciclo de 5 alturas.

## Música (estrutura)

| Tempo | Secção | O que soa | Nível (LUFS M) |
|---|---|---|---|
| 0,0–2,93 | **Intro espacial** | Pad Ré add9 a nascer, com o filtro a abrir de 300 para 2600 Hz. Brilho alto (Fá#5 · Lá5 · Dó#6). Piano invertido (Ré4/Lá4) e prato invertido. O filtro global sobe de 600 para 5000 Hz. Cresce sempre até à aterragem. | −32 → −17 |
| 2,93–3,0 | Vazio | 1 semicolcheia de quase silêncio (−18 dB) antes do drop. | — |
| 3,0 | **DROP** (aterragem) | O filtro abre de vez. Crash e groove completo: bombo no 1, no "e" do 2 e no 3; clap + snap no 2 e no 4; hats em colcheias com semicolcheias leves. Baixo com movimento, arpejo de guitarra, stabs de piano. | −12,6 (impacto) / −14,5 |
| 3–10 | Drop: ecrã e estrutura | D → Bm → G → A. | −14,5 |
| 10–13 | **Respiração** (isolamento) | Sem bombo nem clap. Filtro a 2400 Hz e −2 dB. Hats em semicolcheias a crescer, shaker, baixo sustentado, acordes de piano suaves. Em9 → A9sus. Rufo de palmas 12,5–12,9 e prato invertido; vazio a 12,94. | −16 |
| 13,0 | **Abre na sala** | Crash e florescer grave (impacto #2). Dmaj9 largo no piano (Ré2 → Dó#5) e pad brilhante. | −10,5 |
| 13–16 | Sala | Bombo no 1 e no 3, snap no 2 e no 4, hat meio aberto no contratempo, shaker. Melodia de piano (notas do acorde). D → Bm. | −15,7 |
| 16–21 | **Groove completo** (serviços) | Bombo em 4/4 com pickup, clap + snap, hats em semicolcheias com hat aberto, guitarra com oitava acima no contratempo, stabs. Sem melodia em 16–19 para os pops respirarem; a melodia volta em 19–21. Bm → G → A. | −13,5 |
| 21–25 | Galeria | Groove do drop a −0,9 dB para os swipes e o toque. Crash suave a 21,0. D → Bm. | −15,5 |
| 25–25,93 | Fill | Bombo no 1 e no 2, rufo de palmas 25,5–25,9, prato invertido, filtro a fechar até 6 kHz. Vazio a 25,95. | −12,2 |
| 26,0–30,0 | **Nota final e cauda** | O groove para. Pad de Ré a escurecer (2200 → 700 Hz) e baixo Ré2 longo e suave. | −13,5 → −54 |

## SFX

| Tempo (cue do vídeo) | Momento | Som | Nível |
|---|---|---|---|
| 0,0 → 2,93 · `espaco_riser` | Terra e estrelas, push-in | **Drone subgrave** (Ré1 · Ré2 · Lá2) a crescer. **Riser**: ruído em banda de 320 Hz a 6,2 kHz mais 2 serras filtradas de Ré3 a Ré4, que cortam a 2,93 (vazio antes da aterragem). **Estrelas**: 16 cintilares em pentatónica de Ré alta, com pan aleatório e cauda de sala. | −21 → −15 (−32) |
| 1,0 · `whoosh_orbita` | Órbita, a descer | **Whoosh ascendente** de 0,8 s: 2 camadas de 300 Hz a 4 kHz, pan L→R, mais ar grave. | −19 (−29) |
| 1,8 → 2,6 · `nuvens` (fim pelo plano) | 2 camadas de nuvens e clarão | Vento com **filtro a abrir** (350 Hz → 2,6 kHz), 2 rajadas de nuvem com pan cruzado e clarão agudo suave aos ~2,24 s. | −15,5 (−27) |
| 3,0 · `aterragem` | Aterragem na casa, micro-shake | **Impacto quente** (impacto #1): sub de 92 → 36 Hz em 1,5 s, corpo, baque grave, 2 micro-tremores e cauda de sala. É o drop. | −7 (−11,5) |
| 3,6 · `whoosh_recuo` | A casa vira o hero do site | Sem SFX: pela regra, sem whoosh. O groove do drop cobre o momento. | — |
| 5,5 · `toque_ecra` | Toque em "Sistema" | **Toque:** ponta do dedo no vidro, "tock" tátil, nota Ré6 e háptico. | −16,5 (−12) |
| 6,5 · `whoosh_push` | Push-in no ecrã | Sem SFX: pela regra, sem whoosh. Entra a cadeia de encaixes. | — |
| 7,0 · 7,5 · 8,0 · 8,5 · 9,0 · 9,5 · `encaixe_madeira` | Cortes na batida (fundação → estrutura → contraventamento) | **Encaixes de madeira:** deslize, clack, micro-ressalto e corpo leve. O pitch segue o ciclo 520 · 585 · 470 · 640 · 545 Hz (±2 %) e o pan alterna ±0,15/0,25. | −15,5 (−12) |
| 10,0 → 13,0 · `fibras` (fim pelo plano) | Parede 3D, lã de rocha | **Fibras:** grãos de 3–8 kHz em travelling L→R e cama de roçar. | −25,5 (−19,5) |
| 10,4 → 12,35 · plano `ar` | (o mesmo) | **Ar** discreto: banda de 500 → 1250 → 700 Hz, pan −0,7 → +0,7. | (incluído) |
| 12,0 · `corte_filme06` | Corte para o filme 06 | Sem SFX: fora da estrutura, os cortes não levam encaixe. | — |
| 12,65 · `veio_de_luz` | Lâmina dourada | **Veio de Luz:** brilho agudo estreito L→R e parciais Ré7/Lá7 em sala. | −23 (−13,5) |
| 13,0 · `abertura_musica` | Sala | Florescer grave em Ré2 (impacto #2, na grelha). | −15,5 (−10) |
| 16,0 · `whoosh_telemovel` | O telemóvel volta | **Assentar** discreto (baque de feltro e ar grave). Pela regra, sem whoosh. | −27,5 (−12,5) |
| 16,5 · 17,5 · 18,5 · `pop_servico_1/2/3` | 3 cartões de serviço saltam | **Pops ascendentes, um grau acima de cada vez: Ré5 → Mi5 → Fá#5.** Cada pop tem queda rápida de pitch (1,9f → f), estalo, corpo de "vidro quente" (fundamental com cauda de 0,6 s, 2.º harmónico em triângulo, parcial 2,76f), corpo grave f/2 e um eco de overshoot da mola a +90 ms. Pan −0,25 / 0 / +0,25. | −14,5 (−11) |
| 20,3 · `servicos_regresso` | Os cartões voltam ao ecrã | **Whoosh curto** de 0,42 s: desce de 3,2 k para 0,5 k e as camadas convergem para o centro. Termina num "tuck" grave a +0,4 s. | −21 (−14) |
| 21,0 · `pagina` | Serviços → "Casas Timberline." | Sem SFX: o crash suave da música a 21,0 marca a passagem. | — |
| 22,0 · 23,0 · `swipe` | Galeria | **Swipes** curtos com pan +0,55 → −0,55 e uma variante. | −20 (−12,5) |
| 24,5 · `toque_botao` | "Falar Connosco" | **Toque** (variante Mi6). | −16 (−14) |
| 25,0 · `whoosh_fecho` | O telemóvel recua para o selo | **Assentar** (variante). Sem whoosh. | −27,5 (−12,5) |
| 26,0 · `nota_final` | URL e linha dourada | **Nota final** (impacto #3): piano de Ré arpejado e abafado aos 0,9 s, harmónico Ré6 com cauda de 2,4 s, brilho da linha dourada L→R e florescer em Ré2. Cauda até aos 30 s. | −17 → −34 (cauda) |

## Mapa nome do cue → som
Palavras-chave sem acentos, por esta ordem (ver `classify()`):

| Palavra-chave no nome | Som |
|---|---|
| `aterr` | aterragem |
| `espaco` / `terra` / `estrel` / `drone` / `riser` | espaço |
| `orbita` | órbita |
| `nuve` | nuvens (`…fim` = fim) |
| `regresso` / `return` | regresso |
| `pop` / `servico` / `cartao` | pop (a nota sobe com o índice) |
| `encaix` / `madeira` / `estrutura` / `fundac` / `contravent` | encaixe |
| `corte` | encaixe se t < 10,5; senão nada |
| `toque` / `tap` / `botao` | toque |
| `swipe` / `galeria` | swipe |
| `telemovel` / `fecho` | assentar |
| `fibra` / `isola` | fibras |
| `luz` / `veio` | Veio de Luz |
| `recuo` / `push` / `pagina` | nada |
| `whoosh` sem outra pista | órbita se t < 2,5; regresso se t > 15 |
| `final` / `nota` / `url` | nota final |
| `ar` | ar |
| `acorde` / `musica` / `abertura` / `sala` | nada (a música está na grelha) |

Cues do mesmo tipo a menos de 60 ms uns dos outros fundem-se num só.

## Masterização (`TL_renderAudio`)
- Cadeia de render: HPF 30 Hz → compressor 2,5:1 → limitador −8 dB → tanh, com headroom de ~−4,5 dBFS de pico.
- Depois do render:
  - K-weighting BS.1770 com gating;
  - ganho até −14,0 LUFS (+7,4 dB neste render);
  - limitador de true peak (sobreamostragem 4×, lookahead de 5 ms, release de 120 ms, teto −1,5 dBTP);
  - WAV de 24 bits a 48 kHz.
