/* Timberline — reel de lançamento do site · banda sonora (música + SFX + ambiente) sintetizada em Web Audio.
 * 30,0 s a 120 BPM (batida 0,5 s · compasso 2 s · colcheia 0,25 s). Vídeo a 60 fps (fotograma = t × 60).
 * Tom: Ré maior. Piano de feltro + guitarra limpa (Karplus-Strong) + pads quentes de triângulo + baixo redondo.
 * Progressão: Dmaj9 · Gmaj9 · Bm11 · Gmaj9 · D/F# · A6sus · Em9 · A9sus → (18 s) Dmaj9 · F#m7 · Gmaj9 · Em9 · A9sus → D (27 s).
 * Sem voz-off; sem Toque ORA (a marca é a Timberline).
 *
 * window.makeAudio(ctx, dest, T0, from[, opts])
 *   ctx  — AudioContext ou OfflineAudioContext
 *   dest — nó de destino (normalmente ctx.destination)
 *   T0   — tempo do contexto que corresponde a t = 0 do vídeo
 *   from — segundo de início (playback a meio); só agenda eventos com t >= from (camas longas retomam a meio)
 *   opts — opcional: { stem: 'music' | 'sfx' } para renders de verificação (por omissão: tudo)
 *
 * window.TL_renderAudio([opts]) → Promise<{ b64, lufs, tp, gain }>
 *   Render offline 48 kHz + masterização (K-weighting BS.1770 → ganho para −14 LUFS → limitador de true peak
 *   com lookahead 5 ms e sobreamostragem 4× → teto −1,5 dBTP) → WAV 24 bits em base64.
 *   Se a página não definir window.__renderAudio, este ficheiro define-o a devolver TL_renderAudio().b64.
 *
 * SFX e window.SFX_CUES = [[t, 'nome'], …]: se existir, os tempos dos SFX vêm daí (nomes reconhecidos por
 * palavra-chave, sem acentos; ver classify()). Os tipos sem cue usam os tempos do plano (CUES_PLANO), exceto
 * os opcionais (montantes), que só soam se o vídeo os marcar. Tipos: madeira · recuo · toque · ecra · encaixe ·
 * montante · fibras/fibras-fim · ar · membrana · rolo/rolo-fim · luz · exterior · assentar · swipe · final
 * ('musica' e nomes desconhecidos não disparam SFX). Regra de marca: whooshes só no recuo e na entrada no ecrã;
 * "whoosh_telemovel"/"whoosh_fecho" passam a 'assentar' (baque de feltro discreto, sem whoosh).
 * A música (acordes, pulsação, aberturas de filtro) fica na grelha de 120 BPM e não se move.
 * Para o export, a página deve usar: window.__renderAudio = async () => (await window.TL_renderAudio()).b64;
 *
 * Determinístico: o "acaso" (pitch ±2–3 %, grãos, pássaros, rajadas) vem de hashes e de PRNG com semente fixa;
 * tempos na grelha de amostras. Master: HPF 30 Hz → compressor suave → limitador → tanh suave.
 */
(function () {
  'use strict';
  const DUR = 30;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  /* Tempos do plano (briefing/09-timberline-reel.md §3 + pedido). 'ecra' = momento em que se entra no ecrã
   * (o whoosh cresce 0,55 s antes e acaba nesse instante); 'recuo' = início do recuo (whoosh de 0,85 s). */
  const CUES_PLANO = [
    [0.5, 'madeira'], [1.5, 'recuo'], [5.0, 'toque'], [7.0, 'ecra'], [7.0, 'encaixe'],
    [8.5, 'montante'], [9.5, 'montante'], [10.5, 'montante'],
    [11.0, 'fibras'], [11.4, 'ar'], [14.5, 'rolo'], [17.75, 'rolo-fim'], [18.0, 'exterior'],
    [23.0, 'swipe'], [25.0, 'toque'], [27.0, 'final'],
  ];
  window.TL_CUES_PLANO = CUES_PLANO;

  /* nome do cue → tipo de SFX (palavras-chave, sem acentos; a ordem importa) */
  const classify = (name, t) => {
    const n = String(name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const fim = /fim|end|stop|lift|sai/.test(n);
    if (/encaix|snap|clack/.test(n)) return 'encaixe';
    if (/montante|stud|contravent|corte/.test(n)) return 'montante';
    if (/madeira|wood|knock|seco/.test(n)) return 'madeira';
    if (/recuo|pull|zoom.?out|dolly.?out|afasta/.test(n)) return 'recuo';
    if (/toque|tap|touch|click|clique|botao|button/.test(n)) return 'toque';
    if (/swipe|desliz|galeria|arrasta/.test(n)) return 'swipe';
    if (/telemovel|fecho|phone|assenta/.test(n)) return 'assentar';     // regra: sem whoosh aqui (só recuo e ecrã)
    if (/ecra|screen|push|entrada|mergulh|dive|zoom.?in/.test(n)) return 'ecra';
    if (/whoosh/.test(n)) return t < 4 ? 'recuo' : t < 9 ? 'ecra' : 'assentar';
    if (/membrana|membrane|barreira/.test(n)) return 'membrana';
    if (/fibra|isola|la-de-rocha|wool|fiber/.test(n)) return fim ? 'fibras-fim' : 'fibras';
    if (/rolo|fita|roll|tape|sela|junta/.test(n)) return fim ? 'rolo-fim' : 'rolo';
    if (/luz|glint|brilho|veio|lamina/.test(n)) return 'luz';
    if (/exterior|janela|sala|ambiente|vento|abre|abertura|open|caixilh|conforto/.test(n)) return 'exterior';
    if (/final|nota|logo|url|linha|cta/.test(n)) return 'final';
    if (/^ar\b|air|passagem/.test(n)) return 'ar';
    if (/acorde|musica|music|batida|beat/.test(n)) return 'musica';      // a música vive na grelha: sem SFX
    return null;
  };
  // tipos que só soam se o vídeo os marcar (quando há SFX_CUES): sem movimento, sem som
  const OPCIONAIS = new Set(['montante']);

  const resolveCues = () => {
    let ext = null;
    try { if (Array.isArray(window.SFX_CUES) && window.SFX_CUES.length) ext = window.SFX_CUES; } catch (e) { /* sem cues */ }
    const by = {}, add = (k, t) => { (by[k] = by[k] || []).push(t); }, unknown = [];
    if (ext) ext.forEach(c => {
      if (!c) return; const t = +c[0]; if (!isFinite(t)) return;
      const k = classify(c[1], t);
      if (k) add(k, t); else unknown.push(c);
    });
    const fromExt = new Set(Object.keys(by));
    CUES_PLANO.forEach(([t, k]) => { if (!fromExt.has(k) && !(ext && OPCIONAIS.has(k))) add(k, t); });
    Object.keys(by).forEach(k => by[k].sort((a, b) => a - b));
    // fim do rolo: se o vídeo deu o início mas não o fim, acaba 0,25 s antes do exterior (máx. 3,25 s)
    if (fromExt.has('rolo') && !fromExt.has('rolo-fim')) by['rolo-fim'] = by.rolo.map(t => Math.min(t + 3.25, (by.exterior[0] || 18) - 0.25));
    if (unknown.length && typeof console !== 'undefined') console.warn('[timberline-audio] cues sem som atribuido:', unknown);
    return { by, external: !!ext, unknown };
  };

  window.makeAudio = function (ctx, dest, T0, from, opts) {
    from = Math.max(0, +from || 0); opts = opts || {};
    const sr = ctx.sampleRate, at = t => T0 + t, on = t => t >= from - 1e-4;
    const q = t => Math.round(t * sr) / sr; // grelha de amostras
    const rnd = (t, k = 0) => { const x = Math.sin(t * 127.1 + k * 311.7 + 17.13) * 43758.5453; return x - Math.floor(x); };
    const vary = (t, k = 0, amt = 0.03) => 1 + (rnd(t, k) * 2 - 1) * amt;
    let seed = 0x71B3E9; const prng = () => { seed = (seed + 0x6D2B79F5) | 0; let z = Math.imul(seed ^ (seed >>> 15), 1 | seed); z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z; return ((z ^ (z >>> 14)) >>> 0) / 4294967296; };

    /* ruído branco, rosa e castanho (determinísticos) */
    const nb = ctx.createBuffer(1, sr * 2, sr), nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = prng() * 2 - 1;
    const pb = ctx.createBuffer(1, sr * 6, sr), pd = pb.getChannelData(0);
    { let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0; for (let i = 0; i < pd.length; i++) { const w = prng() * 2 - 1; b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852; b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898; pd[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .11; b6 = w * .115926; } }
    const bb = ctx.createBuffer(1, sr * 4, sr), bd = bb.getChannelData(0);
    { let y = 0; for (let i = 0; i < bd.length; i++) { y = (y + 0.02 * (prng() * 2 - 1)) * 0.998; bd[i] = y * 3.5; } }
    const NZ = { w: nb, p: pb, b: bb };

    /* reverbs: ruído com decaimento e passa-baixo progressivo (cauda escurece: madeira, sala quente) */
    const mkRev = (secs, decay, pre, a0, a1) => {
      const r = ctx.createConvolver(), n = Math.ceil(sr * secs), ir = ctx.createBuffer(2, n, sr), p = Math.floor(pre * sr);
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c); let y = 0;
        for (let i = p; i < n; i++) { const x = (i - p) / (n - p), a = a0 * Math.pow(a1 / a0, x); y += a * ((prng() * 2 - 1) - y); d[i] = y * Math.pow(1 - x, decay); }
        for (let k = 0; k < 6; k++) { const j = p + Math.floor((0.004 + 0.011 * k + 0.004 * prng()) * sr); if (j < n) d[j] += (0.5 - 0.06 * k) * (prng() < 0.5 ? -1 : 1); } // primeiras reflexões
      }
      r.buffer = ir; return r;
    };

    /* master: HPF 30 Hz → compressor suave → limitador → tanh suave */
    const master = ctx.createGain(); master.gain.value = 0.9;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 30; hp.Q.value = 0.7;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -22; comp.knee.value = 12; comp.ratio.value = 2.5; comp.attack.value = 0.02; comp.release.value = 0.25;
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -8; lim.knee.value = 2; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.1;
    const clip = ctx.createWaveShaper(); { const cv = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1; cv[i] = Math.tanh(1.2 * x) / Math.tanh(1.2); } clip.curve = cv; }
    master.connect(hp); hp.connect(comp); comp.connect(lim); lim.connect(clip); clip.connect(dest);

    /* barramentos
     * música: instrumentos + hall + room + delay → mBus → mlpf (intro filtrada / selagem) → mlvl (nível por secção) → master
     * SFX:    sBus + room/hall → sOut → master (sem filtro global) */
    const mlvl = ctx.createGain();
    const mlpf = ctx.createBiquadFilter(); mlpf.type = 'lowpass'; mlpf.Q.value = 0.6; mlpf.connect(mlvl);
    const mBus = ctx.createGain(); mBus.gain.value = 0.22; mBus.connect(mlpf);
    const send = (node, to, g) => { const s = ctx.createGain(); s.gain.value = g; node.connect(s); s.connect(to); };
    const hallM = mkRev(3.4, 2.4, 0.024, 0.55, 0.06), hallMG = ctx.createGain(); hallMG.gain.value = 0.36; hallM.connect(hallMG); hallMG.connect(mBus);
    const roomM = mkRev(0.7, 3.5, 0.006, 0.6, 0.15), roomMG = ctx.createGain(); roomMG.gain.value = 0.18; roomM.connect(roomMG); roomMG.connect(mBus);
    // delay ping-pong da guitarra (colcheia pontuada 0,375 s), escuro
    const dIn = ctx.createGain(), dOut = ctx.createGain(); dOut.gain.value = 0.32; dOut.connect(mBus); send(dOut, hallM, 0.4);
    { const d1 = ctx.createDelay(1), d2 = ctx.createDelay(1); d1.delayTime.value = 0.375; d2.delayTime.value = 0.375;
      const l1 = ctx.createBiquadFilter(), l2 = ctx.createBiquadFilter(); l1.type = l2.type = 'lowpass'; l1.frequency.value = l2.frequency.value = 2200;
      const f1 = ctx.createGain(), f2 = ctx.createGain(); f1.gain.value = f2.gain.value = 0.36;
      const p1 = ctx.createStereoPanner(), p2 = ctx.createStereoPanner(); p1.pan.value = 0.55; p2.pan.value = -0.55;
      dIn.connect(d1); d1.connect(l1); l1.connect(p1); p1.connect(dOut); l1.connect(f1); f1.connect(d2); d2.connect(l2); l2.connect(p2); p2.connect(dOut); l2.connect(f2); f2.connect(d1); }

    const sOut = ctx.createGain(); sOut.connect(master);
    const sBus = ctx.createGain(); sBus.gain.value = 0.2; sBus.connect(sOut);
    const roomS = mkRev(0.5, 4, 0.004, 0.7, 0.2), roomSG = ctx.createGain(); roomSG.gain.value = 0.3; roomS.connect(roomSG); roomSG.connect(sOut);
    const hallS = mkRev(3.6, 2.2, 0.02, 0.5, 0.05), hallSG = ctx.createGain(); hallSG.gain.value = 0.38; hallS.connect(hallSG); hallSG.connect(sOut);
    if (opts.stem === 'music') sOut.gain.value = 0;
    if (opts.stem !== 'sfx') mlvl.connect(master);

    /* automação por pontos, retomável a meio: [t, v, modo] — 'l' linear (omissão), 'e' exponencial, 's' salto */
    const autom = (param, pts) => {
      let i = 0; while (i < pts.length && pts[i][0] <= from) i++;
      let v0;
      if (i === 0) v0 = pts[0][1]; else if (i === pts.length) v0 = pts[i - 1][1];
      else { const [ta, va] = pts[i - 1], [tb, vb, m] = pts[i]; const x = (from - ta) / Math.max(1e-6, tb - ta);
        v0 = m === 's' ? va : m === 'e' ? Math.max(va, 1e-4) * Math.pow(Math.max(vb, 1e-4) / Math.max(va, 1e-4), x) : va + (vb - va) * x; }
      param.setValueAtTime(v0, at(from));
      for (; i < pts.length; i++) { const [t, v, m] = pts[i];
        if (m === 's') param.setValueAtTime(v, at(t)); else if (m === 'e') param.exponentialRampToValueAtTime(Math.max(v, 1e-4), at(t)); else param.linearRampToValueAtTime(v, at(t)); }
    };
    // filtro e nível da música: intro filtrada · abre no 1.º acorde (3,0) · aberta com a pulsação (7,0) ·
    // fecha e baixa −7 dB sob o rolo (14,5–18) · abre de vez a 18,0 · −1,7 dB sob os acentos da galeria (22–26)
    autom(mlpf.frequency, [[0, 420], [2.9, 700, 'e'], [3.0, 3200, 's'], [6.9, 6500, 'e'], [7.0, 20000, 's'], [14.3, 20000], [14.8, 1300, 'e'],
      [17.2, 1300], [18.0, 20000, 'e'], [30, 20000]]);
    autom(mlvl.gain, [[0, 1], [14.3, 1], [14.8, 0.45], [17.4, 0.45], [18.0, 1], [21.8, 1], [22.3, 0.9], [26.3, 0.9], [27, 1], [30, 1]]);

    /* ---------- primitivas ---------- */
    const panNode = (p0, p1, t, dur) => { const p = ctx.createStereoPanner(); p.pan.setValueAtTime(p0, at(Math.max(t, from))); if (p1 !== p0) p.pan.linearRampToValueAtTime(p1, at(t + dur)); return p; };
    const tone = (t, type, f0, f1, dur, g, out, atk = 0.005, pan = 0) => {
      t = q(t); atk = Math.max(0.0015, atk); dur = q(Math.max(dur, atk + 0.012));
      const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, at(t)); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, at(t + dur));
      const e = ctx.createGain(); e.gain.setValueAtTime(0.0001, at(t)); e.gain.exponentialRampToValueAtTime(g, at(t + atk)); e.gain.exponentialRampToValueAtTime(0.0001, at(t + dur));
      const p = ctx.createStereoPanner(); p.pan.value = pan;
      o.connect(e); e.connect(p); p.connect(out); o.start(at(t)); o.stop(at(t + dur + 0.05)); return p;
    };
    const noise = (t, dur, type, f0, f1, g, out, Q = 1, pan0 = 0, pan1 = pan0, shape = 0.5, src = 'w') => {
      t = q(t); dur = q(Math.max(dur, 0.003));
      const s = ctx.createBufferSource(); s.buffer = NZ[src]; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = Q; f.frequency.setValueAtTime(f0, at(t)); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, at(t + dur));
      const e = ctx.createGain(); e.gain.setValueAtTime(0.0001, at(t)); e.gain.exponentialRampToValueAtTime(g, at(t + q(Math.max(0.0012, dur * shape)))); e.gain.exponentialRampToValueAtTime(0.0001, at(t + dur));
      const p = panNode(pan0, pan1, t, dur);
      s.connect(f); f.connect(e); e.connect(p); p.connect(out); s.start(at(t), rnd(t, 9) * 1.5); s.stop(at(t + dur + 0.05)); return p;
    };
    // cama longa de ruído (retoma a meio): filtro e ganho por pontos absolutos
    const bed = (t0, t1, src, type, fPts, Q, gPts, pan0, pan1, out, offs = 0) => {
      if (t1 <= from) return null; const s = Math.max(t0, from);
      const b = ctx.createBufferSource(); b.buffer = NZ[src]; b.loop = true;
      const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = Q; autom(f.frequency, fPts);
      const e = ctx.createGain(); autom(e.gain, gPts);
      const p = ctx.createStereoPanner(); autom(p.pan, [[t0, pan0], [t1, pan1]]);
      b.connect(f); f.connect(e); e.connect(p); p.connect(out);
      b.start(at(s), (offs + (s - t0)) % b.buffer.duration); b.stop(at(t1 + 0.05)); return { e, p, f };
    };

    /* ---------- instrumentos ---------- */
    // piano de feltro: forma de onda com parciais 1/k^1.25 (7.º parcial quase nulo, ponto de ataque do martelo),
    // 2 cordas desafinadas ±0,7 cents + fundamental, passa-baixo que escurece, dupla queda e abafador no note-off
    const PW = (() => { const N = 20, re = new Float32Array(N), im = new Float32Array(N); for (let k = 1; k < N; k++) im[k] = Math.pow(k, -1.25) * (k === 7 || k === 14 ? 0.12 : 1); return ctx.createPeriodicWave(re, im); })();
    const piano = (t, m, vel = 0.6, dur = 2, pan = 0, out = mBus, rev = hallM, revAmt = 0.45) => {
      if (!on(t)) return; t = q(t);
      const f = mtof(m), g = 0.085 * vel * Math.pow(261.63 / f, 0.2);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.5;
      lp.frequency.setValueAtTime(Math.min(f * (2.5 + 7 * vel), 9000), at(t)); lp.frequency.setTargetAtTime(Math.min(f * 1.8 + 300, 5000), at(t + 0.01), 0.45);
      const e = ctx.createGain(); e.gain.setValueAtTime(0, at(t)); e.gain.linearRampToValueAtTime(g, at(t + 0.004));
      e.gain.setTargetAtTime(g * 0.42, at(t + 0.006), 0.22); e.gain.setTargetAtTime(0, at(t + 0.45), 1.7 * Math.pow(220 / f, 0.45));
      const off = t + Math.max(0.1, dur); e.gain.setTargetAtTime(0, at(off), 0.1);
      const p = ctx.createStereoPanner(); p.pan.value = pan;
      [[1.0004, 0.5, PW], [0.9996, 0.5, PW], [1, 0.3, null]].forEach(([r, a, w]) => {
        const o = ctx.createOscillator(); if (w) o.setPeriodicWave(w); else o.type = 'sine'; o.frequency.value = f * r;
        const gg = ctx.createGain(); gg.gain.value = a; o.connect(gg); gg.connect(lp); o.start(at(t)); o.stop(at(off + 0.8));
      });
      lp.connect(e); e.connect(p); p.connect(out); send(p, rev, revAmt); send(p, out === mBus ? roomM : roomS, 0.25);
      noise(t, 0.012, 'lowpass', 2200, 700, g * 0.3, out, 0.7, pan, pan, 0.15); // feltro do martelo
    };
    const roll = (t, notes, vel, dur, spread = 0.6, step = 0.016, out, rev, revAmt) =>
      notes.forEach((m, i) => piano(t + i * step, m, vel * (0.9 + 0.1 * (i === notes.length - 1)), dur - i * step, (i / Math.max(1, notes.length - 1) - 0.5) * spread, out, rev, revAmt));
    // piano invertido (inchar até ao acorde): ganho exponencial a subir, corta seco no alvo
    const revPiano = (tEnd, m, len, g) => {
      const t0 = tEnd - len; if (tEnd <= from) return; const s = Math.max(t0, from), f = mtof(m);
      const o = ctx.createOscillator(); o.setPeriodicWave(PW); o.frequency.value = f;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; autom(lp.frequency, [[t0, 500], [tEnd, 3200, 'e']]);
      const e = ctx.createGain(); autom(e.gain, [[t0, 0.0005], [tEnd - 0.01, g, 'e'], [tEnd + 0.012, 0.0001, 'e']]);
      o.connect(lp); lp.connect(e); e.connect(mBus); send(e, hallM, 0.5); o.start(at(s)); o.stop(at(tEnd + 0.05));
    };

    // guitarra limpa: Karplus-Strong (palheta suave, posição de ataque a 18 %), buffers em cache por nota
    const ksCache = {};
    const ksBuf = (m) => {
      if (ksCache[m]) return ksCache[m];
      const f = mtof(m), N = Math.floor(sr / f), len = Math.floor(sr * 3.2), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
      let s2 = (m * 2654435761) >>> 0; const r = () => { s2 = (Math.imul(s2, 1664525) + 1013904223) >>> 0; return s2 / 4294967296 * 2 - 1; };
      const ex = new Float32Array(N); let lv = 0; for (let i = 0; i < N; i++) { lv += 0.5 * (r() - lv); ex[i] = lv; }
      const pp = Math.max(1, Math.round(N * 0.18)); for (let i = 0; i < N; i++) d[i] = ex[i] - (i >= pp ? 0.9 * ex[i - pp] : 0);
      const T60 = 2.8 * Math.pow(196 / f, 0.5), dd = Math.pow(10, -3 / (T60 * f));
      for (let i = N; i < len; i++) d[i] = dd * 0.5 * (d[i - N] + (i - N - 1 >= 0 ? d[i - N - 1] : d[i - N]));
      let pk = 0; for (let i = 0; i < len; i++) pk = Math.max(pk, Math.abs(d[i])); for (let i = 0; i < len; i++) d[i] /= pk || 1;
      return (ksCache[m] = { b, rate: f * (N + 0.5) / sr });
    };
    const guitar = (t, m, vel = 0.5, dur = 0.6, pan = 0.3) => {
      if (!on(t)) return; t = q(t); const k = ksBuf(m), g = 0.075 * vel;
      const s = ctx.createBufferSource(); s.buffer = k.b; s.playbackRate.value = k.rate;
      const body = ctx.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 210; body.Q.value = 1; body.gain.value = 3;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3400; lp.Q.value = 0.5;
      const e = ctx.createGain(); e.gain.setValueAtTime(0, at(t)); e.gain.linearRampToValueAtTime(g, at(t + 0.002)); e.gain.setTargetAtTime(0, at(t + dur), 0.09);
      const p = ctx.createStereoPanner(); p.pan.value = pan;
      s.connect(body); body.connect(lp); lp.connect(e); e.connect(p); p.connect(mBus); send(p, dIn, 0.45); send(p, hallM, 0.22);
      s.start(at(t)); s.stop(at(t + dur + 0.6));
    };
    // pad quente: pares de triângulos desafinados (L/R) + serra muito baixa ao centro, passa-baixo por pontos
    const pad = (t0, t1, notes, cut, g, fin = 0.3, fout = 0.3, width = 0.5) => {
      if (t1 <= from) return; const s = Math.max(t0, from);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.4; autom(lp.frequency, Array.isArray(cut) ? cut : [[t0, cut]]);
      const e = ctx.createGain(); autom(e.gain, [[t0, 0], [t0 + fin, g], [t1 - fout, g], [t1, 0]]);
      lp.connect(e); e.connect(mBus); send(e, hallM, 0.6);
      notes.forEach((m, i) => {
        const f = mtof(m);
        [[-7, -width, 'triangle', 0.5], [7, width, 'triangle', 0.5], [0, 0, 'sawtooth', 0.07]].forEach(([det, pn, ty, gv]) => {
          const o = ctx.createOscillator(); o.type = ty; o.frequency.value = f; o.detune.value = det + (i % 2 ? 1.5 : -1.5);
          const gg = ctx.createGain(); gg.gain.value = gv; const p = ctx.createStereoPanner(); p.pan.value = pn;
          o.connect(gg); gg.connect(p); p.connect(lp); o.start(at(s)); o.stop(at(t1 + 0.05));
        });
      });
    };
    // baixo redondo: seno + triângulo + 2.º harmónico leve, passa-baixo 650 Hz
    const bass = (t, m, dur, g = 0.15) => {
      if (!on(t)) return; t = q(t); const f = mtof(m);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 650; lp.Q.value = 0.6;
      const e = ctx.createGain(); e.gain.setValueAtTime(0, at(t)); e.gain.linearRampToValueAtTime(g, at(t + 0.008)); e.gain.setTargetAtTime(g * 0.72, at(t + 0.02), 0.12); e.gain.setTargetAtTime(0, at(t + dur), 0.05);
      [[1, 'sine', 1], [1, 'triangle', 0.3], [2, 'sine', 0.1]].forEach(([r, ty, a]) => { const o = ctx.createOscillator(); o.type = ty; o.frequency.value = f * r; const gg = ctx.createGain(); gg.gain.value = a; o.connect(gg); gg.connect(lp); o.start(at(t)); o.stop(at(t + dur + 0.4)); });
      lp.connect(e); e.connect(mBus);
    };
    // pulsação discreta: bombo de feltro, escova, shaker
    const kick = (t, g = 0.5) => { if (!on(t)) return; tone(t, 'sine', 118, 46, 0.3, g * 0.5, mBus, 0.004); noise(t, 0.012, 'lowpass', 1400, 500, g * 0.08, mBus, 0.7, 0, 0, 0.2); };
    const brush = (t, g = 0.5) => { if (!on(t)) return; send(noise(t, 0.16, 'bandpass', 3600 * vary(t, 21, 0.04), 2600, g * 0.06, mBus, 0.8, 0.12, 0.12, 0.25), roomM, 0.6); };
    const shaker = (t, g = 0.5) => { if (on(t)) noise(t, 0.07, 'bandpass', 7200, 7800, g * 0.045, mBus, 1.1, -0.3, -0.3, 0.55); };
    const revCym = (tEnd, len, g) => { if (on(tEnd - len)) send(noise(tEnd - len, len, 'highpass', 3500, 8000, g, mBus, 0.6, -0.2, 0.2, 0.96), hallM, 0.5); };

    /* ---------- música ---------- */
    // p: voicing do piano · pad · a: arpejo da guitarra · b: baixo (MIDI)
    const CH = {
      D:  { b: 38, p: [50, 57, 61, 64, 66], pad: [57, 61, 64, 66], a: [62, 66, 69, 73] }, // Dmaj9
      G:  { b: 43, p: [55, 59, 62, 66, 69], pad: [55, 62, 66, 69], a: [59, 62, 66, 69] }, // Gmaj9
      Bm: { b: 47, p: [54, 57, 61, 64],     pad: [54, 57, 62, 66], a: [59, 62, 66, 69] }, // Bm11
      DF: { b: 42, p: [57, 62, 64, 69],     pad: [57, 62, 64, 66], a: [62, 66, 69, 74] }, // D/F#
      As: { b: 45, p: [57, 62, 64, 66, 71], pad: [57, 62, 64, 71], a: [64, 69, 71, 74] }, // A6sus
      Em: { b: 40, p: [55, 62, 66, 71],     pad: [55, 59, 62, 66], a: [59, 62, 66, 71] }, // Em9
      A9: { b: 45, p: [55, 59, 62, 64],     pad: [55, 59, 62, 64], a: [62, 64, 67, 71] }, // A9sus
      Fm: { b: 42, p: [57, 61, 64, 69],     pad: [57, 61, 64, 69], a: [61, 64, 69, 73] }, // F#m7
    };
    const TLN = [[3, 5, 'D'], [5, 7, 'G'], [7, 9, 'Bm'], [9, 11, 'G'], [11, 13, 'DF'], [13, 14.5, 'As'], [14.5, 16.5, 'Em'], [16.5, 18, 'A9'],
      [18, 20, 'D'], [20, 22, 'Fm'], [22, 24, 'G'], [24, 25, 'Em'], [25, 26.5, 'A9']];
    const PULSE = [[7, 14.5], [20, 26.5]];
    const inPulse = t => PULSE.some(([a, b]) => t >= a - 1e-6 && t < b - 0.2);

    // intro (0–3): 0,5 s de silêncio absoluto; drone de Ré muito filtrado a nascer; piano invertido a inchar até ao 1.º acorde
    pad(0.5, 3.15, [50, 57, 62], 380, 0.045, 2.2, 0.15, 0.3);
    revPiano(3.0, 62, 1.3, 0.035); revPiano(3.0, 69, 1.0, 0.025);

    TLN.forEach(([a, b, k]) => {
      const c = CH[k];
      const sec = a < 7 ? 'abre' : a < 14.5 ? 'pulso' : a < 18 ? 'sela' : a < 20 ? 'sala' : 'final';
      const vel = { abre: 0.7, pulso: 0.5, sela: 0.38, sala: 0.85, final: 0.5 }[sec];
      const pg = { abre: 0.022, pulso: 0.018, sela: 0.02, sala: 0.026, final: 0.018 }[sec];
      const cut = { abre: 1500, pulso: 1700, sela: 1100, sala: [[a, 1200], [a + 2, 2600, 'e']], final: 1800 }[sec];
      pad(a - 0.15, b + (b === 26.5 ? 0.35 : 0.15), c.pad, cut, pg, a === 3 ? 0.35 : 0.3, b === 26.5 ? 0.5 : 0.3);
      roll(a, sec === 'sala' ? [38, ...c.p] : c.p, vel, (b - a) + 0.05, sec === 'sala' ? 0.9 : 0.6, sec === 'sala' ? 0.022 : 0.016);
      // baixo: sustentado fora da pulsação; colcheias com acentos na pulsação
      if (!inPulse(a)) bass(a, c.b, b - a, sec === 'sela' ? 0.11 : 0.15);
      else for (let u = a; u < b - 1e-6; u += 0.25) {
        if (!inPulse(u)) break;
        const beat = Math.abs(u - Math.round(u * 2) / 2) < 1e-6, down = Math.abs(u - Math.round(u)) < 1e-6;
        bass(u, c.b + ((Math.round(u * 4) % 8 === 6) ? 12 : 0), beat ? 0.2 : 0.12, (down ? 0.15 : beat ? 0.12 : 0.085) * (sec === 'final' ? 0.9 : 1));
      }
    });
    // pulsação (entra a 7,0 com o encaixe; sai a 14,5 para o rolo; volta a 20,0 depois de a sala respirar)
    PULSE.forEach(([a, b], pi) => {
      const lv = pi === 0 ? 1 : 0.95;
      for (let u = a; u < b - 0.2; u += 0.25) {
        const k = Math.round((u - a) * 4), down = k % 4 === 0, half = k % 4 === 2;
        if (down) kick(u, 0.55 * lv * (k % 8 === 0 ? 1 : 0.8));
        if (half) brush(u + 0.008, 0.5 * lv);
        if (k % 2 === 1) shaker(u + 0.012, (0.4 + 0.15 * rnd(u, 22)) * lv);
        // guitarra: arpejo em colcheias com padrão 0-1-2-3-2-1-3-2, ligeiro swing e dinâmica por hash
        const ch = CH[TLN.find(([x, y]) => u >= x - 1e-6 && u < y - 1e-6)[2]];
        const pat = [0, 1, 2, 3, 2, 1, 3, 2][k % 8];
        guitar(u + (k % 2 ? 0.01 : 0), ch.a[pat], (k % 2 ? 0.42 : 0.55) * (0.9 + 0.2 * rnd(u, 23)) * lv, 0.42, pat % 2 ? 0.35 : -0.1);
      }
    });
    // melodia de piano (poucas notas, sempre notas do acorde)
    [[4.0, 76, 0.36], [4.5, 78, 0.3], [6.0, 81, 0.34], [6.5, 78, 0.28], [12.0, 78, 0.3], [12.5, 76, 0.26],
     [19.0, 76, 0.32], [19.5, 78, 0.28], [20.5, 81, 0.38], [21.0, 78, 0.34], [21.5, 76, 0.3],
     [22.5, 83, 0.36], [23.0, 81, 0.32], [23.5, 78, 0.28], [24.5, 79, 0.3], [25.0, 78, 0.28], [25.5, 76, 0.28]]
      .forEach(([t, m, v]) => piano(t + 0.006, m, v, 0.9, 0.18));
    // passagem para a sala: prato invertido + piano invertido (Ré5/Lá5) a inchar até 18,0; brilho em oitava alta na sala
    revCym(18.0, 1.1, 0.05); revPiano(18.0, 74, 0.9, 0.022); revPiano(18.0, 81, 0.7, 0.016);
    pad(17.9, 26.7, [74, 78, 81], [[17.9, 1800], [19.5, 3500, 'e'], [26.7, 3000]], 0.009, 0.8, 0.6, 0.8);
    // cauda (27–30): pad de Ré muito suave por baixo da nota final
    pad(27.0, 30.0, [50, 57, 64, 66], 900, 0.016, 0.4, 1.5, 0.6);

    /* ---------- SFX ---------- */
    const X = {
      // madeira seca: contacto + modos de uma tábua (inarmónicos, curtos) + corpo grave
      knock: (t, g = 0.5, f0 = 380, pan = 0, dry = 0.25, tail = roomS) => {
        if (!on(t)) return; const v = vary(t, 1, 0.03);
        noise(t, 0.006, 'bandpass', 3200 * v, 2600 * v, g * 0.5, sBus, 1.2, pan, pan, 0.15);
        [[1, 1, 0.11], [2.17, 0.5, 0.065], [3.9, 0.28, 0.035], [5.6, 0.14, 0.022]].forEach(([r, a, d]) =>
          send(tone(t, 'sine', f0 * v * r, f0 * v * r * 0.985, d, g * a * 0.6, sBus, 0.0015, pan), tail, dry));
        tone(t, 'sine', 150 * v, 85 * v, 0.09, g * 0.45, sBus, 0.002, pan);
      },
      // ENCAIXE (assinatura 2): deslize curto da peça → clack de madeira → assenta (micro-ressalto) + corpo grave (impacto #1)
      snap: (t, g = 1, pan = 0) => {
        if (!on(t - 0.05)) return;
        noise(t - 0.05, 0.05, 'bandpass', 900, 1700, 0.05 * g, sBus, 1.5, pan, pan, 0.85);
        X.knock(t, 0.62 * g, 520, pan, 0.45);
        X.knock(t + 0.038, 0.2 * g, 575, pan, 0.45);
        tone(t, 'sine', 110, 52, 0.34, 0.28 * g, sBus, 0.003, pan);
        send(noise(t, 0.25, 'lowpass', 1500, 200, 0.06 * g, sBus, 0.7, pan, pan, 0.02, 'p'), roomS, 0.6);
      },
      // montantes ao fundo: encaixes pequenos, mais sala, pitch e pan variados
      stud: (t, i = 0) => { const pan = [-0.45, 0.4, -0.15, 0.25][i % 4]; X.knock(t, 0.28 * vary(t, 31, 0.1), 470 * vary(t, 32, 0.06), pan, 0.8, hallS); },
      // TOQUE (assinatura 1): ponta do dedo no vidro + "tock" tátil + nota curta afinada (Ré6; 2.º toque Mi6) + háptico
      tap: (t, i = 0, g = 1.8, pan = 0) => {
        if (!on(t)) return; const v = vary(t, 4, 0.02), f = (i % 2 ? 1318.51 : 1174.66) * vary(t, 5, 0.004);
        noise(t, 0.005, 'highpass', 2500 * v, 4200 * v, g * 0.35, sBus, 0.7, pan, pan, 0.2);
        tone(t, 'triangle', 300 * v, 170 * v, 0.03, g * 0.5, sBus, 0.0015, pan);
        send(tone(t + 0.004, 'sine', f, f, 0.14, g * 0.2, sBus, 0.002, pan), roomS, 0.6);
        tone(t + 0.004, 'sine', f * 2, f * 2, 0.04, g * 0.04, sBus, 0.002, pan);
        tone(t, 'sine', 92, 70, 0.05, g * 0.28, sBus, 0.003, pan);
      },
      // swipe da galeria: curto e seco, pan da direita para a esquerda (a galeria avança)
      swipe: (t, i = 0, g = 2.6) => {
        if (!on(t)) return; const v = vary(t, 15, 0.03), p0 = i % 2 ? 0.45 : 0.55, p1 = -p0;
        send(noise(t, 0.2, 'bandpass', 1500 * v, 4200 * v, g, sBus, 1.6, p0, p1, 0.35, 'p'), roomS, 0.4);
        noise(t, 0.16, 'bandpass', 700 * v, 900 * v, g * 0.35, sBus, 1.2, p0, p1, 0.4, 'p');
      },
      // whoosh do recuo (curto, 0,85 s): o ar "abre" para os lados (duas camadas a divergir) e desce de tom
      whooshOut: (t, g = 0.8) => {
        if (!on(t)) return;
        send(noise(t, 0.85, 'bandpass', 2600, 480, g, sBus, 1.1, 0, -0.5, 0.3, 'p'), roomS, 0.35);
        send(noise(t + 0.01, 0.85, 'bandpass', 2400, 520, g, sBus, 1.1, 0, 0.5, 0.3, 'p'), roomS, 0.35);
        noise(t, 0.7, 'lowpass', 600, 180, g * 0.5, sBus, 0.7, 0, 0, 0.3, 'p');
      },
      // whoosh da entrada no ecrã: cresce 0,55 s e fecha no instante da entrada (converge para o centro)
      whooshIn: (t, g = 0.42) => {
        if (!on(t - 0.55)) return;
        send(noise(t - 0.55, 0.57, 'bandpass', 420, 3200, g, sBus, 1.2, -0.5, 0, 0.92, 'p'), roomS, 0.35);
        send(noise(t - 0.54, 0.56, 'bandpass', 460, 3000, g, sBus, 1.2, 0.5, 0, 0.92, 'p'), roomS, 0.35);
        noise(t, 0.3, 'highpass', 3000, 6000, g * 0.25, sBus, 0.7, 0, 0, 0.05, 'p');
      },
      // fibras da lã de rocha: grãos finos (crepitar seco) a acompanhar o travelling L→R + cama de roçar
      fibers: (t0, t1) => {
        if (t1 <= from) return; const L = t1 - t0, n = Math.floor(L * 34);
        for (let k = 0; k < n; k++) {
          const u = t0 + L * (k + rnd(t0, 100 + k)) / n, x = (u - t0) / L, r = rnd(u, 101);
          if (!on(u)) continue;
          const f = 3200 + 5000 * rnd(u, 102), env = Math.sqrt(Math.sin(Math.PI * Math.min(1, Math.max(0, x))));
          noise(u, 0.004 + 0.012 * r, 'bandpass', f, f * 0.9, 0.35 * (0.4 + 0.6 * rnd(u, 103)) * env, sBus, 2.2, -0.7 + 1.4 * x + (rnd(u, 104) - 0.5) * 0.4, -0.7 + 1.4 * x, 0.2);
        }
        bed(t0, t1, 'p', 'bandpass', [[t0, 2600], [t1, 3800, 'e']], 0.9, [[t0, 0], [t0 + 0.6, 0.3], [t1 - 0.5, 0.3], [t1, 0]], -0.6, 0.6, sBus, 1.1);
      },
      // passagem de ar discreta (o travelling): banda larga a varrer L→R
      airPass: (t, d = 2.6, g = 0.3) => {
        bed(t, t + d, 'p', 'bandpass', [[t, 500], [t + d * 0.5, 1250, 'e'], [t + d, 700, 'e']], 0.8, [[t, 0], [t + d * 0.45, g], [t + d, 0]], -0.7, 0.7, sBus, 2.3);
      },
      // ROLO NA FITA (assinatura 3): pressão → rolar com textura (rotação ~7 Hz) + grão do adesivo + "stick" → levantar
      roller: (t0, t1) => {
        if (t1 <= from) return; const L = t1 - t0, mid = t0 + L * 0.55;
        const SP = [[0, 0], [0.12, 1], [0.48, 1], [0.55, 0.72], [0.64, 1], [0.86, 0.95], [1, 0]].map(([x, v]) => [t0 + x * L, v]);
        const spAt = u => { for (let i = 1; i < SP.length; i++) if (u <= SP[i][0]) { const [a, va] = SP[i - 1], [b, vb] = SP[i]; return va + (vb - va) * (u - a) / Math.max(1e-6, b - a); } return 0; };
        const scale = (pts, k) => pts.map(([u, v]) => [u, v * k]);
        // pressão inicial: baque mole + adesivo a agarrar
        if (on(t0)) { tone(t0, 'sine', 160, 95, 0.09, 0.22, sBus, 0.003); noise(t0, 0.035, 'lowpass', 1100, 400, 0.12, sBus, 0.8, 0, 0, 0.1); noise(t0 + 0.01, 0.05, 'bandpass', 1300, 2200, 0.06, sBus, 1.3, 0, 0, 0.2); }
        // cama do rolar (banda média) com modulação de rotação (LFO cuja frequência segue a velocidade)
        const rb = bed(t0, t1, 'p', 'bandpass', [[t0, 380], [mid, 520, 'e'], [t1, 420, 'e']], 0.9, scale(SP, 0.22), -0.08, 0.08, sBus, 0.7);
        if (rb) { const s = Math.max(t0, from), lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.type = 'sine';
          autom(lfo.frequency, SP.map(([u, v]) => [u, 0.5 + 7 * v])); autom(lg.gain, scale(SP, 0.11)); lfo.connect(lg); lg.connect(rb.e.gain); lfo.start(at(s)); lfo.stop(at(t1 + 0.05)); send(rb.p, roomS, 0.25); }
        bed(t0, t1, 'b', 'lowpass', [[t0, 170]], 0.7, scale(SP, 0.3), 0, 0, sBus, 1.7);                       // ronco do rolo
        bed(t0, t1, 'w', 'highpass', [[t0, 2800]], 0.7, scale(SP, 0.017), -0.1, 0.1, sBus, 0.3);              // grão da fita
        // micro-crepitar do adesivo, densidade proporcional à velocidade
        for (let u = t0 + 0.04; u < t1 - 0.04; u += 1 / 55) { const r = rnd(u, 120); if (r > spAt(u) * 0.85 || !on(u)) continue;
          const f = 1400 + 2600 * rnd(u, 121); noise(u, 0.002 + 0.004 * rnd(u, 122), 'bandpass', f, f * 0.95, 0.085 * (0.5 + rnd(u, 123)), sBus, 1.5, (rnd(u, 124) - 0.5) * 0.25, 0, 0.2); }
        // "stick": a fita agarra e solta (tsk curto) a cada ~0,4 s
        for (let u = t0 + 0.3, k = 0; u < t1 - 0.3; u += 0.36 + 0.12 * rnd(t0, 130 + k), k++) { if (!on(u)) continue;
          noise(u, 0.03 + 0.015 * rnd(u, 131), 'bandpass', 1100 * vary(u, 132, 0.08), 1900, 0.11 * spAt(u), sBus, 1.6, 0, 0, 0.12); tone(u, 'triangle', 230, 140, 0.016, 0.05 * spAt(u), sBus, 0.001); }
        // levantar o rolo: a fita descola um pouco (peel) + clique
        if (on(t1)) { noise(t1, 0.07, 'bandpass', 2000, 900, 0.09, sBus, 1.4, 0, 0, 0.1); X.knock(t1 + 0.06, 0.08, 640, 0, 0.3); }
      },
      // membrana a estender-se: folha macia a desenrolar (banda média, sem corpo de whoosh) + estalidos finos
      membrane: (t, d = 0.8, g = 2.4) => {
        if (!on(t)) return;
        noise(t, d, 'bandpass', 1100, 2300, g * 0.25, sBus, 0.7, -0.3, 0.3, 0.45, 'p');
        for (let k = 0; k < 14; k++) { const u = t + d * (k + rnd(t, 140 + k)) / 14, f = 3000 + 3000 * rnd(u, 141); noise(u, 0.003, 'bandpass', f, f, g * 0.25 * (0.4 + 0.6 * rnd(u, 142)), sBus, 2, -0.3 + 0.6 * k / 13, -0.3 + 0.6 * k / 13, 0.2); }
      },
      // veio de luz dourado: brilho agudo estreito L→R + 2 parciais (Ré7/Lá7) na sala — não é um whoosh
      glint: (t, d = 0.7, g = 0.16) => {
        if (!on(t)) return;
        send(noise(t, d, 'bandpass', 6000, 9000, g, sBus, 3, -0.7, 0.7, 0.5), hallS, 0.5);
        [2349.32, 3520].forEach((f, i) => send(tone(t + 0.1 + i * 0.12, 'sine', f, f, 0.9, g * 0.12, sBus, 0.05, -0.3 + 0.6 * i), hallS, 0.8));
      },
      // telemóvel volta / recua (22, 26): assentar discreto (baque de feltro + ar grave curto) — regra: sem whoosh
      settle: (t, i = 0, g = 0.2) => {
        if (!on(t)) return; const v = vary(t, 150, 0.04);
        tone(t + 0.12, 'sine', 120 * v, 78 * v, 0.14, g * 0.45, sBus, 0.006);
        noise(t, 0.35, 'lowpass', 500, 220, g * 0.25, sBus, 0.7, i % 2 ? -0.2 : 0.2, 0, 0.6, 'p');
      },
      // exterior (sala): vento leve nas árvores (2 bandas L/R com rajadas por hash) + folhas + pássaros discretos
      outdoor: (t0, t1 = DUR) => {
        const env = [[t0, 0], [t0 + 0.8, 1], [22.0, 1], [22.6, 0.5], [26.5, 0.5], [27.4, 0.8], [29.0, 0.8], [29.95, 0]];
        const envAt = u => { for (let i = 1; i < env.length; i++) if (u <= env[i][0]) { const [a, va] = env[i - 1], [b, vb] = env[i]; return va + (vb - va) * (u - a) / Math.max(1e-6, b - a); } return 0; };
        const gust = (ch, base) => { const pts = []; for (let u = t0; u <= t1 + 1e-6; u += 0.6) pts.push([u, base * envAt(u) * (0.55 + 0.45 * rnd(u, 200 + ch))]); pts.push([t1, 0]); return pts; };
        bed(t0, t1, 'p', 'bandpass', [[t0, 380]], 0.6, gust(0, 0.45), -0.6, -0.5, sBus, 0.4);
        bed(t0, t1, 'p', 'bandpass', [[t0, 760]], 0.5, gust(1, 0.34), 0.55, 0.6, sBus, 3.1);
        bed(t0, t1, 'w', 'bandpass', [[t0, 5200]], 0.6, gust(2, 0.075), 0.3, 0.2, sBus, 0.9);
        [[0.7, -0.6, 1], [1.55, -0.55, 0.7], [2.9, 0.65, 0.8], [3.4, 0.7, 0.55], [6.8, -0.4, 0.4], [10.3, 0.5, 0.45], [11.1, 0.45, 0.35]]
          .forEach(([d, pan, a], i) => X.bird(t0 + d, pan, 0.14 * a, i));
      },
      bird: (t, pan, g, i) => {
        const n = 2 + Math.floor(rnd(t, 210) * 3), base = 3000 + 1400 * rnd(t, 211);
        for (let k = 0, u = t; k < n; k++) {
          const len = 0.05 + 0.04 * rnd(u, 212), f0 = base * (1 + 0.15 * rnd(u, 213)), f1 = f0 * (rnd(u, 214) < 0.5 ? 1.3 : 0.78);
          if (on(u)) { send(tone(u, 'sine', f0, f1, len, g, sBus, 0.008, pan), hallS, 0.25); tone(u, 'sine', f0 * 2, f1 * 2, len * 0.6, g * 0.08, sBus, 0.008, pan); }
          u += len + 0.04 + 0.06 * rnd(u, 215); }
      },
      // 18,0: a música abre — florescer grave suave (impacto #2, sem ataque)
      bloom: (t) => { if (!on(t)) return; tone(t, 'sine', 73.42, 71.5, 1.6, 0.2, sBus, 0.04); send(noise(t, 1.2, 'lowpass', 900, 250, 0.03, sBus, 0.7, -0.3, 0.3, 0.1, 'p'), hallS, 0.5); },
      // 27,0: nota final curta (piano Ré, abafado aos 0,9 s) + harmónico de guitarra Ré6 + linha dourada + florescer (impacto #3)
      finale: (t) => {
        if (!on(t)) return;
        roll(t, [50, 57, 66, 74], 0.6, 0.9, 0.5, 0.012, sBus, hallS, 0.85);
        send(tone(t + 0.04, 'sine', 1174.66, 1174.66, 2.4, 0.04, sBus, 0.004, 0.15), hallS, 1);
        tone(t + 0.04, 'sine', 2349.32, 2349.32, 0.5, 0.006, sBus, 0.004, 0.15);
        send(noise(t, 0.7, 'bandpass', 5000, 9000, 0.03, sBus, 2, -0.6, 0.6, 0.3), hallS, 0.5);
        tone(t, 'sine', 73.42, 72, 1.8, 0.2, sBus, 0.02);
      },
    };

    const { by: C } = resolveCues();
    const g0 = k => (C[k] || []);
    g0('madeira').forEach(t => X.knock(t, 0.5, 380));
    g0('recuo').forEach(t => X.whooshOut(t));
    g0('ecra').forEach(t => X.whooshIn(t));
    g0('toque').forEach((t, i) => X.tap(t, i));
    g0('encaixe').forEach((t, i) => X.snap(t, i === 0 ? 1.35 : 0.9));
    g0('montante').forEach((t, i) => X.stud(t, i));
    const rolo0 = g0('rolo')[0] ?? 14.5;
    const fibEnd = (i, t, a) => g0('fibras-fim')[i] ?? Math.max(t + 0.5, Math.min(a[i + 1] ?? Infinity, rolo0) - 0.1);
    g0('fibras').forEach((t, i, a) => X.fibers(t, fibEnd(i, t, a)));
    const fib1 = g0('fibras').length ? fibEnd(0, g0('fibras')[0], g0('fibras')) : rolo0;
    g0('ar').forEach(t => X.airPass(t, Math.max(0.6, Math.min(2.6, fib1 - t - 0.2))));
    g0('membrana').forEach(t => X.membrane(t));
    g0('luz').forEach(t => X.glint(t));
    g0('assentar').forEach((t, i) => X.settle(t, i));
    g0('rolo').forEach((t, i) => X.roller(t, Math.max(t + 0.6, g0('rolo-fim')[i] ?? t + 3.25)));
    g0('exterior').forEach((t, i) => { if (i === 0) { X.outdoor(t, DUR); X.bloom(t); } });
    g0('swipe').forEach((t, i) => X.swipe(t, i));
    g0('final').forEach((t, i) => { if (i === 0) X.finale(t); });
  };

  /* ---------- masterização offline (−14 LUFS integrados, true peak ≤ −1,5 dBTP) ---------- */
  const biq = (x, b0, b1, b2, a1, a2) => { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; };
  const lufs = (chs, sr) => { // ITU-R BS.1770-4 (coeficientes pela formulação do pyloudnorm, válida para qualquer sr)
    let K = Math.tan(Math.PI * 1681.9744509555319 / sr), Q = 0.7071752369554193, Vh = Math.pow(10, 3.99984385397 / 20), Vb = Math.pow(Vh, 0.4996667741545416), a0 = 1 + K / Q + K * K;
    const s1 = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0];
    K = Math.tan(Math.PI * 38.13547087613982 / sr); Q = 0.5003270373253953; a0 = 1 + K / Q + K * K;
    const s2 = [1, -2, 1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0];
    const z = chs.map(x => { const y = biq(biq(x, ...s1), ...s2); const c = new Float64Array(y.length + 1); for (let i = 0; i < y.length; i++) c[i + 1] = c[i] + y[i] * y[i]; return c; });
    const B = Math.round(0.4 * sr), H = Math.round(0.1 * sr), n = chs[0].length, blocks = [];
    for (let s = 0; s + B <= n; s += H) { let e = 0; z.forEach(c => { e += (c[s + B] - c[s]) / B; }); blocks.push(e); }
    const L = e => -0.691 + 10 * Math.log10(e), abs = blocks.filter(e => L(e) > -70); if (!abs.length) return -Infinity;
    const rel = L(abs.reduce((a, b) => a + b, 0) / abs.length) - 10, g = abs.filter(e => L(e) > rel);
    return L(g.reduce((a, b) => a + b, 0) / g.length);
  };
  // interpolação 4× (sinc com janela de Hann, 24 tomadas por fase) para medir/limitar o true peak
  const TPC = [1, 2, 3].map(p => { const c = []; let s = 0; for (let k = -11; k <= 12; k++) { const x = k - p / 4, w = 0.5 + 0.5 * Math.cos(Math.PI * x / 12.5), v = (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x)) * w; c.push(v); s += v; } return c.map(v => v / s); });
  const tpEnv = (x) => { // pico interpolado entre i e i+1
    const n = x.length, o = new Float32Array(n);
    for (let i = 0; i < n; i++) { let m = Math.abs(x[i]); if (i + 1 < n) m = Math.max(m, Math.abs(x[i + 1]));
      if (i >= 11 && i + 12 < n) for (let p = 0; p < 3; p++) { const c = TPC[p]; let v = 0; for (let k = 0; k < 24; k++) v += c[k] * x[i - 11 + k]; m = Math.max(m, Math.abs(v)); }
      o[i] = m; }
    return o;
  };
  const limitTP = (L, R, sr, ceil) => {
    const n = L.length, eL = tpEnv(L), eR = tpEnv(R), req = new Float32Array(n), A = Math.max(1, Math.round(0.005 * sr));
    for (let i = 0; i < n; i++) { const m = Math.max(eL[i], eR[i], i ? Math.max(eL[i - 1], eR[i - 1]) : 0); req[i] = m > ceil ? ceil / m : 1; }
    // mínimo deslizante para a frente (lookahead A) → média móvel A (ataque suave, nunca acima do pedido) → release 120 ms
    const mn = new Float32Array(n), dq = new Int32Array(n); let h = 0, tl = 0;
    for (let i = n - 1; i >= 0; i--) { while (tl > h && req[dq[tl - 1]] >= req[i]) tl--; dq[tl++] = i; while (dq[h] > i + A - 1) h++; mn[i] = req[dq[h]]; }
    const g = new Float32Array(n); let acc = 0; for (let i = 0; i < n; i++) { acc += mn[i]; if (i >= A) acc -= mn[i - A]; g[i] = acc / Math.min(i + 1, A); }
    const rel = Math.exp(-1 / (0.12 * sr)); let r = 1;
    for (let i = 0; i < n; i++) { r = Math.min(g[i], r * rel + (1 - rel)); L[i] *= r; R[i] *= r; }
  };
  const tpMax = (L, R) => { let m = 0; [L, R].forEach(x => { const e = tpEnv(x); for (let i = 0; i < e.length; i++) m = Math.max(m, e[i]); }); return 20 * Math.log10(m || 1e-9); };
  const wav24 = (L, R, sr) => {
    const n = L.length, dv = new DataView(new ArrayBuffer(44 + n * 6)); const ws = (o, s) => [...s].forEach((ch, i) => dv.setUint8(o + i, ch.charCodeAt(0)));
    ws(0, 'RIFF'); dv.setUint32(4, 36 + n * 6, true); ws(8, 'WAVE'); ws(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true);
    dv.setUint32(24, sr, true); dv.setUint32(28, sr * 6, true); dv.setUint16(32, 6, true); dv.setUint16(34, 24, true); ws(36, 'data'); dv.setUint32(40, n * 6, true);
    const put = (o, v) => { let s = Math.round(Math.max(-1, Math.min(1, v)) * 8388607); if (s < 0) s += 16777216; dv.setUint8(o, s & 255); dv.setUint8(o + 1, (s >> 8) & 255); dv.setUint8(o + 2, (s >> 16) & 255); };
    for (let i = 0; i < n; i++) { put(44 + i * 6, L[i]); put(47 + i * 6, R[i]); }
    const bytes = new Uint8Array(dv.buffer); let bin = ''; for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768)); return btoa(bin);
  };
  window.TL_master = (L0, R0, sr, target = -14, ceilDb = -1.5) => {
    const ceil = Math.pow(10, ceilDb / 20); let g = Math.pow(10, (target - lufs([L0, R0], sr)) / 20), L, R, l = 0;
    for (let it = 0; it < 6; it++) {
      L = Float32Array.from(L0, v => v * g); R = Float32Array.from(R0, v => v * g);
      limitTP(L, R, sr, ceil); l = lufs([L, R], sr);
      if (Math.abs(target - l) < 0.05) break; g *= Math.pow(10, (target - l) / 20);
    }
    const fo = Math.round(0.03 * sr); for (let i = 0; i < fo; i++) { const k = i / fo; L[L.length - 1 - i] *= k; R[R.length - 1 - i] *= k; } // 30 ms de fade no último fotograma
    return { L, R, lufs: l, tp: tpMax(L, R), gainDb: 20 * Math.log10(g) };
  };
  window.TL_renderAudio = async (o = {}) => {
    const sr = 48000, ctx = new OfflineAudioContext(2, Math.ceil(sr * DUR), sr);
    window.makeAudio(ctx, ctx.destination, 0, 0, o);
    const buf = await ctx.startRendering(); const L0 = buf.getChannelData(0), R0 = buf.getChannelData(1);
    if (o.raw) return { b64: wav24(L0, R0, sr), lufs: lufs([L0, R0], sr), tp: tpMax(L0, R0), gainDb: 0 };
    const m = window.TL_master(L0, R0, sr, o.target ?? -14, o.ceil ?? -1.5);
    return { b64: wav24(m.L, m.R, sr), lufs: m.lufs, tp: m.tp, gainDb: m.gainDb };
  };
  if (typeof window.__renderAudio !== 'function') window.__renderAudio = async () => (await window.TL_renderAudio()).b64;
  window.TL_resolveCues = resolveCues;
})();
