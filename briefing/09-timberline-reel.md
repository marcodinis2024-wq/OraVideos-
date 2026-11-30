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

## 6. Atualização depois de ler o site real (timberline.pt)

**Material do cliente.** O site tem 13 filmes próprios (`assets/clientes/timberline/filmes/`, 10 s cada, em versão 1920×1080 e em retrato 810×1080):
- fundação, estrutura, contraventamento, isolamento, fachada, conforto, acabamentos;
- casa, entrada, sala-cozinha, quartos, suite, final.

Há ainda uma galeria de 6 fotos de projetos, o logótipo (PNG de 500 px) e 5 ícones do sistema.

**Decisão de imagem: 3D em código + filmes do cliente.**

| Momento | Material |
|---|---|
| 07–11 s (estrutura) | `film-02-estrutura` / `film-03-contraventamento`, com a mesma linguagem visual do site |
| 11–14,5 s (isolamento) | parede 3D (lã de rocha entre montantes) + `film-04-isolamento` no final do travelling |
| 14,5–18 s (selagem) | só a parede 3D: não há filme desse pormenor |
| 18–22 s (sala) | `film-10-sala-cozinha` / `film-06-conforto` |
| 26–30 s (fecho) | `film-13-final` em fundo desfocado |
| Gancho | macro da parede 3D com o mesmo look quente dos filmes |

**Factos do site, para não errarmos no texto:**
- **Isolamento:** "Fibra de madeira + lã de rocha · Euroclasse A1"; a lã de rocha fica no miolo das paredes. "Isolamento entre montantes" e o visual de lã de rocha estão corretos.
- **Estanqueidade:**
  - o site fala em "membranas betuminosas aplicadas por fusão térmica" (cobertura) e "barreiras de vapor inteligentes";
  - a fita com rolo **não aparece no site**, mas a selagem de juntas da barreira de vapor é prática corrente;
  - proposta de texto: **"Barreira de vapor selada"** (mais fiel) em vez de "Selagem das juntas". A confirmar.
- **Benefícios** (texto do próprio site): "Sustentabilidade · Eficiência Energética · Durabilidade · Rapidez de Construção". Usar dois deles no plano de 22–26 s.
- **Botão de contacto real:** "Falar Connosco", e não "Iniciar Conversa". Usamos o rótulo real.
- **Projetos:** a secção chama-se "Casas Timberline.", com 6 imagens de "Moradia Wood Frame".

**Marca observada no site:**
- logótipo dourado em selo circular com casa e "TIMBERLINE · Construção Wood Frame";
- fundos escuros quentes e dourado (#d4af5a, aproximado);
- tipografia:
  - Cabinet Grotesk 700/900 nos títulos (servida pela fontshare, bloqueada neste ambiente);
  - Inter Tight no texto;
  - JetBrains Mono em kickers e etiquetas.

## 7. Versão 2: mais animada (feedback do cliente)

Pedidos:
- ritmo mais animado;
- gancho novo: queda do espaço até uma casa Timberline;
- os serviços saltam do ecrã do telemóvel como pop-ups;
- retirar a barreira de vapor.

**Melhorias às ideias:**
- **Gancho com história:** "De todos os lugares do mundo…" (no espaço) → "…este pode ser o seu." (ao aterrar na casa). Faz a pergunta e dá a resposta em 3,5 s.
- **Aterragem:** a câmara aterra na casa acabada do `film-08-casa`, o timelapse do cliente com o jardim, a piscina e a luz dourada. Ao recuar, revela-se que é o hero do site (floresta vista de cima), o que dá um match natural com o telemóvel.
- **Serviços:** são três cartões de vidro 3D que saltam do ecrã para a câmara, um em cada batida, com mola e overshoot. Cada cartão tem o número, o título e a linha do site. Depois voltam a entrar no ecrã.
- **Animação e energia:** cortes na batida, speed ramps nos filmes, micro camera shake na aterragem e um drop musical aos 3,0 s.

**Mantém-se:** a estrutura, o isolamento (parede 3D + filme 06), a sala com o Veio de Luz, a galeria e o fecho com a galeria, o selo e o URL.

| t (s) | Imagem | Texto | Som |
|---|---|---|---|
| 0,0–1,0 | Terra inteira (NASA Apollo 17) com estrelas e um push-in rápido | De todos os lugares do mundo… | Drone espacial e riser |
| 1,0–1,8 | Vista de órbita (NASA), atmosfera a brilhar, a descer | | Whoosh ascendente |
| 1,8–2,6 | Atravessa 2 camadas de nuvens (blur de velocidade e um clarão branco suave) | | Vento e passagem de ar |
| 2,6–3,6 | Floresta vista de cima e a câmara desce até à casa (`film-08`, fim); micro-shake aos 3,0 | …este pode ser o seu. | Drop e impacto suave aos 3,0 |
| 3,6–6,5 | Recuo: a casa vista de cima é o hero do site no telemóvel; scroll e toque em "Sistema" | O novo site da Timberline | Toque no ecrã |
| 6,5–10,0 | Push-in no ecrã e cortes na batida: 01 fundação → 02 estrutura → 03 contraventamento (speed ramps) | Estrutura Wood Frame | Encaixes de madeira na batida |
| 10,0–13,0 | Parede 3D com lã de rocha entre montantes → `film-06` | Isolamento entre montantes | Fibras e ar |
| 13,0–16,0 | Veio de Luz → sala (`film-10`) | Da estrutura ao conforto | A música abre |
| 16,0–21,0 | O telemóvel volta; 3 cartões de serviço saltam do ecrã aos 16,5 / 17,5 / 18,5 s e regressam aos 20,3 s | Três formas de construir consigo. · 01 Moradias Personalizadas · 02 Chave na Mão · 03 Estruturas em Madeira | 3 pops ascendentes e um whoosh de regresso |
| 21,0–25,0 | Galeria "Casas Timberline." com 2 swipes e toque em "Falar Connosco" aos 24,5 s | Moradias à medida | Swipes e toque |
| 25,0–30,0 | Telemóvel com a galeria, selo, "www.timberline.pt" e a linha dourada aos 26,0 s | Explore o novo site | Nota final |

Imagens de stock: `assets/stock/timberline/`, com os créditos em `CREDITOS.md`. A Terra e a órbita são da NASA; as nuvens são do Unsplash.
