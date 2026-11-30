# Reel de lançamento Timberline · 30 s · plano revisto

Base: o guião enviado pelo cliente, «Entre na casa antes de ela existir.». Este documento mantém a ideia central e propõe melhorias antes da produção.

Formato:
- vertical 1080×1920, 60 fps;
- 120 BPM: a batida é 0,5 s (30 fotogramas) e o compasso é 2 s; os cortes caem na batida;
- 30 s ao todo.

## 1. O que funciona e mantemos
- **Big idea:** a parede como porta de entrada para o site. É clara e própria da marca, e não é genérica de construtora.
- **Estrutura:** gancho → novidade (site) → sistema em 3 passos → recompensa (casa) → negócio → convite.
- **Uma mensagem por plano**, com o texto a contar a história sem som.
- **Som por ação:** toque, encaixe da madeira e rolo na fita. Os whooshes ficam só para entrar e sair do telemóvel.
- **Luz:** abertura escura e tátil; a sala é o plano mais luminoso.

## 2. Melhorias propostas

| # | Problema no guião original | Melhoria |
|---|---|---|
| 1 | Os planos de pormenor (lã de rocha à face dos montantes, rolo a selar a fita na membrana) não existem em banco de imagens. O Unsplash só tem lã de vidro rosa e espuma projetada, que é **outro material**. Usar isso como "o sistema Timberline" seria enganador. | Os segmentos 07–18 s passam a uma **secção de parede em 3D construída em código**: os montantes encaixam, a lã de rocha preenche os vãos com fibras visíveis, a membrana estende-se e a fita sela a junta. É rigoroso, premium e coerente com a direção "telemóvel com presença física". Se o cliente tiver vídeo ou fotos reais de obra, entram aqui em vez do 3D (é a opção preferida para os planos amplos). |
| 2 | O gancho mostra um macro e só depois o telemóvel. Há risco de o espectador não perceber que está a ver o site. | O gancho passa a ser **um único recuo contínuo**: macro da parede (a imagem do hero do site) → recuo → moldura do telemóvel → telemóvel inteiro. Sem corte: o espectador "sai" da parede e percebe que estava dentro do site. |
| 3 | "Vemos a página inicial real": falta a captura do site. | Captura real do site em 1080×(altura total) com scroll suave, a partir de timberline.pt (ver §5). |
| 4 | Os segmentos de 3–4 s não batem no tempo musical. | Os tempos foram ajustados à grelha de 0,5 s (tabela abaixo). Os 3 sons-assinatura caem em batidas fortes. |
| 5 | A secção "Projetos" pede fotos reais de moradias. | Usar as fotos de projetos que estão no site. Nunca stock apresentado como obra da Timberline. |
| 6 | Não há uma razão para escolher Wood Frame. | Uma linha de benefício, só se estiver no site do cliente (por exemplo, rapidez de execução ou eficiência). **Sem números inventados**: fica em aberto até lermos o site. |
| 7 | O CTA final é só o URL. | O URL **e** o botão "Iniciar Conversa", que já existe no site. O CTA fica acima de 1500 px, fora da zona da legenda do Instagram. |

## 3. Storyboard revisto (t em segundos)

| t | Imagem e movimento | Texto | Som |
|---|---|---|---|
| 0,0–3,0 | Macro da aresta de madeira + lã de rocha (hero do site ou 3D). Luz lateral a varrer a textura. A partir de 1,5 s há um recuo contínuo e a moldura do telemóvel entra. | O que há por trás desta parede? | 0,5 s de silêncio, toque seco de madeira a 0,5 s, whoosh curto no recuo |
| 3,0–7,0 | Telemóvel em grafite, em 3/4 → de frente (rotateY −24°→−4°), sombra suave. Scroll real da página inicial; um toque abre "Sistema" a 5,0 s. | O novo site da Timberline | Primeiro acorde a 3,0 s; toque tátil a 5,0 s |
| 7,0–11,0 | Push-in no ecrã até a moldura desaparecer. A linha de um montante do site faz **match cut** com o montante 3D, e a estrutura monta-se em profundidade. | Estrutura Wood Frame | Encaixe de madeira a 7,0 s; entra a pulsação |
| 11,0–14,5 | Travelling lateral ao longo da parede 3D: a lã de rocha preenche os vãos até à face dos montantes e o foco passa da madeira para as fibras. | Isolamento entre montantes | Fibras + ar discreto a acompanhar o movimento |
| 14,5–18,0 | Pormenor: a membrana estende-se e o rolo pressiona a fita sobre a junta, que fica como linha vertical. | Selagem das juntas | Rolo e fita em primeiro plano; a música baixa |
| 18,0–22,0 | **Match cut** da linha da fita para a caixilharia de uma janela. A câmara afasta-se e revela a sala com luz natural: é o plano mais luminoso. Fica 2 s a respirar. | Da estrutura ao conforto | A música abre a 18,0 s; ambiente exterior suave |
| 22,0–26,0 | Volta ao telemóvel: a secção "Projetos" é uma galeria com 2 swipes e termina no botão "Iniciar Conversa". | Moradias à medida · Wood Frame · Chave na mão | 2 acentos leves (swipe, toque) |
| 26,0–30,0 | O telemóvel fica ao lado do logótipo, com o site visível. O URL entra com uma linha dourada a 27,0 s e fica legível 3 s. | Explore o novo site · www.timberline.pt | Nota final a 27,0 s e cauda ambiente |

## 4. Direção técnica
- **Telemóvel:** modelo em CSS 3D (perspetiva de 2200, cantos de 120 px, aro grafite com reflexo desenhado e sombra de contacto). O ecrã mostra a captura real com scroll determinístico.
- **Parede 3D:** prismas CSS para os montantes (veio de madeira em textura gerada) e lã de rocha com fibras em canvas, com seed fixa. A membrana é uma superfície semitranslúcida e a fita é uma faixa com brilho.
- **Paleta:** extraída do site e do logótipo (brand kit em `brands/timberline/`). Tons quentes na madeira e dourado só para a marca e os pontos de atenção.
- **Som:**
  - música sintetizada a 120 BPM, que cresce da estrutura para a sala;
  - foley sintetizado (toque, encaixe de madeira, rolo e fita, fibras, ar);
  - mistura a cerca de −14 LUFS, com pico abaixo de −1 dBTP.

## 5. O que falta para produzir
1. **Site:** a rede deste ambiente bloqueia o timberline.pt. Ou se autoriza o acesso, ou o cliente envia uma gravação de ecrã vertical do site (página inicial, Sistema, Projetos, contacto).
2. **Logótipo** da Timberline (SVG ou PNG transparente) e, se existirem, a fonte e as cores oficiais.
3. **Fotos/vídeo reais** de obra e da sala ou moradia acabada (opcional, mas preferido nos segmentos 7–11 s e 18–22 s). Sem elas, a sala vem de banco de imagens, identificada internamente como ilustrativa.
4. **Confirmação** da linha de benefício (§2, ponto 6), se a quiserem incluir.
