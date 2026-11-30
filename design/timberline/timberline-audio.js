/* Timberline — reel de lançamento do site · v2 "mais animada" · banda sonora (música + SFX) sintetizada em Web Audio.
 * Plano: briefing/09-timberline-reel.md §7. 30,0 s a 120 BPM (batida 0,5 s · compasso 2 s · semicolcheia 0,125 s). 60 fps.
 * Tom: Ré maior. Identidade quente (madeira, piano de feltro, guitarra limpa Karplus-Strong, pads de triângulo) com groove:
 * bombo, clap/snap, hi-hats leves, baixo com movimento, arpejo de guitarra e stabs de piano. Sem voz-off; sem Toque ORA.
 * Estrutura: 0–3 intro espacial (drone, riser, estrelas) → 3,0 DROP (aterragem) → 10–13 respiração (isolamento, sem bombo,
 * riser) → 13,0 abre na sala → 16–21 groove completo (serviços) → 21–25 galeria → 25–26 fill → 26,0 nota final, cauda até 30.
 * Progressão (compassos de 2 s a partir de 3,0): D · Bm · G · A · Em A · D · Bm · G · A · D · Bm · G → D.
 *
 * window.makeAudio(ctx, dest, T0, from[, opts])
 *   ctx  — AudioContext ou OfflineAudioContext
 *   dest — nó de destino (normalmente ctx.destination)
 *   T0   — tempo do contexto que corresponde a t = 0 do vídeo
 *   from — segundo de início (playback a meio); só agenda eventos com t >= from (camas longas retomam a meio)
 *   opts — opcional: { stem: 'music' | 'sfx' } para renders de verificação (por omissão: tudo)
 *
 * window.TL_renderAudio([opts]) → Promise<{ b64, lufs, tp, gainDb }>
 *   Render offline 48 kHz + masterização (K-weighting BS.1770 → ganho para −14 LUFS → limitador de true peak
 *   com lookahead 5 ms e sobreamostragem 4× → teto −1,5 dBTP) → WAV 24 bits em base64.
 *   Para o export, a página deve usar: window.__renderAudio = async () => (await window.TL_renderAudio()).b64;
 *   (se a página não definir __renderAudio, este ficheiro define-o assim).
 *
 * SFX e window.SFX_CUES = [[t, 'nome'], …]: se existir, os tempos dos SFX vêm daí (nomes reconhecidos por palavra-chave,
 * sem acentos; ver classify()). Os tipos sem cue usam os tempos do plano (CUES_PLANO). Tipos: espaco · orbita ·
 * nuvens/nuvens-fim · aterragem · toque · encaixe · fibras/fibras-fim · ar · luz · pop · regresso · assentar · swipe · final
 * ('musica' e nomes desconhecidos não disparam SFX; os desconhecidos aparecem num console.warn).
 * Whooshes só na órbita (1,0) e no regresso dos cartões (20,3). Impactos graves (3): aterragem 3,0 · abertura 13,0 · final 26,0.
 * A música (acordes, groove, aberturas de filtro, vazios antes dos drops) fica na grelha de 120 BPM e não se move.
 *
 * Determinístico: o "acaso" (pitch ±2–4 %, grãos, estrelas) vem de hashes e de PRNG com semente fixa; tempos na grelha
 * de amostras. Master: HPF 30 Hz → compressor suave → limitador → tanh suave.
 */
(function () {
  'use strict';
  const DUR = 30;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  /* Tempos do plano (§7). 'aterragem' também marca o fim do riser; 'nuvens-fim' fecha a passagem de ar. */
  const CUES_PLANO = [
    [0.0, 'espaco'], [1.0, 'orbita'], [1.8, 'nuvens'], [2.6, 'nuvens-fim'], [3.0, 'aterragem'],
    [5.5, 'toque'], [6.5, 'encaixe'], [7.5, 'encaixe'], [8.5, 'encaixe'], [9.5, 'encaixe'],
    [10.0, 'fibras'], [10.4, 'ar'], [13.0, 'fibras-fim'], [13.0, 'luz'],
    [16.5, 'pop'], [17.5, 'pop'], [18.5, 'pop'], [20.3, 'regresso'],
    [21.8, 'swipe'], [22.8, 'swipe'], [24.5, 'toque'], [26.0, 'final'],
  ];
  window.TL_CUES_PLANO = CUES_PLANO;

  /* nome do cue → tipo de SFX (palavras-chave, sem acentos; a ordem importa) */
  const classify = (name, t) => {
    const n = String(name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const fim = /fim|end|stop|sai/.test(n);
    if (/aterr|landing|impact/.test(n)) return 'aterragem';
    if (/espaco|space|terra|earth|estrel|star|drone|riser/.test(n)) return 'espaco';
    if (/orbita|orbit/.test(n)) return 'orbita';
    if (/nuve|cloud/.test(n)) return fim ? 'nuvens-fim' : 'nuvens';
    if (/regresso|return|recolhe|entram|volta.*cart|cart.*volta/.test(n)) return 'regresso';
    if (/pop|servico|cartao|cartoes|card/.test(n)) return 'pop';
    if (/encaix|snap|clack|montante|fundac|estrutura|contravent|madeira|wood/.test(n)) return 'encaixe';
    if (/corte/.test(n)) return t < 10.5 ? 'encaixe' : 'musica';         // cortes na batida só levam encaixe na estrutura
    if (/toque|tap|touch|click|clique|botao|button/.test(n)) return 'toque';
    if (/swipe|desliz|galeria|arrasta/.test(n)) return 'swipe';
    if (/telemovel|fecho|phone|assenta/.test(n)) return 'assentar';
    if (/fibra|isola|wool|fiber/.test(n)) return fim ? 'fibras-fim' : 'fibras';
    if (/luz|veio|glint|brilho|lamina/.test(n)) return 'luz';
    if (/recuo|push|pagina/.test(n)) return 'musica';                    // sem SFX próprio (a música/crash cobre; whooshes só órbita e regresso)
    if (/whoosh/.test(n)) return t < 2.5 ? 'orbita' : t > 15 ? 'regresso' : null;
    if (/final|nota|url|linha|selo|logo|cta/.test(n)) return 'final';
    if (/^ar\b|_ar\b|air|passagem/.test(n)) return 'ar';
    if (/acorde|musica|music|batida|beat|drop|sala|abre|abertura|recuo/.test(n)) return 'musica'; // a música vive na grelha
    return null;
  };

  const resolveCues = () => {
    let ext = null;
    try { if (Array.isArray(window.SFX_CUES) && window.SFX_CUES.length) ext = window.SFX_CUES; } catch (e) { /* sem cues */ }
    const by = {}, add = (k, t) => { const a = (by[k] = by[k] || []); if (!a.some(x => Math.abs(x - t) < 0.06)) a.push(t); }, unknown = [];
    if (ext) ext.forEach(c => {
      if (!c) return; const t = +c[0]; if (!isFinite(t)) return;
      const k = classify(c[1], t);
      if (k) add(k, t); else unknown.push(c);
    });
    const fromExt = new Set(Object.keys(by));
    CUES_PLANO.forEach(([t, k]) => { if (!fromExt.has(k)) add(k, t); });
    Object.keys(by).forEach(k => by[k].sort((a, b) => a - b));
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
    const pumpB = ctx.createGain(); pumpB.connect(mBus);  // sidechain do baixo
    const pumpP = ctx.createGain(); pumpP.connect(mBus);  // sidechain dos pads (mais leve)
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
      lp.connect(e); e.connect(pumpP); send(e, hallM, 0.6);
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
      lp.connect(e); e.connect(pumpB);
    };
    // pulsação discreta: bombo de feltro, escova, shaker
    /* ---------- bateria (groove quente, com sidechain leve no baixo e nos pads) ---------- */
    const pump = (t) => { if (!on(t)) return; [[pumpB, 0.5, 0.24], [pumpP, 0.62, 0.32]].forEach(([n, d, rel]) => { n.gain.setValueAtTime(1, at(Math.max(from, t - 0.004))); n.gain.linearRampToValueAtTime(d, at(t + 0.008)); n.gain.linearRampToValueAtTime(1, at(t + rel)); }); };
    const kick = (t, g = 1, doPump = true) => {
      if (!on(t)) return;
      tone(t, 'sine', 150, 47, 0.34, g * 0.42, mBus, 0.003);
      tone(t, 'triangle', 260, 100, 0.03, g * 0.1, mBus, 0.002);
      noise(t, 0.006, 'lowpass', 3500, 1500, g * 0.05, mBus, 0.7, 0, 0, 0.2);
      if (doPump) pump(t);
    };
    const clap = (t, g = 1) => { if (!on(t)) return; [0, 0.008, 0.017].forEach((d, i) => { const p = noise(t + d, i === 2 ? 0.13 : 0.016, 'bandpass', 1500 * vary(t, 24, 0.03), 1150, g * (i === 2 ? 0.05 : 0.03), mBus, 1.2, 0.05, 0.05, 0.06); if (i === 2) { send(p, roomM, 1); send(p, hallM, 0.2); } }); tone(t, 'triangle', 200, 165, 0.06, g * 0.02, mBus, 0.002); };
    const fsnap = (t, g = 1) => { if (!on(t)) return; send(noise(t, 0.03, 'bandpass', 2600 * vary(t, 25, 0.04), 2200, g * 0.06, mBus, 1.4, -0.1, -0.1, 0.08), roomM, 0.8); tone(t, 'sine', 1900, 1500, 0.015, g * 0.02, mBus, 0.001, -0.1); };
    const hat = (t, g = 1, open = false) => { if (on(t)) noise(t, open ? 0.16 : 0.03, 'bandpass', 9200 * vary(t, 26, 0.02), 10200, g * 0.03, mBus, 0.7, 0.28, 0.28, 0.08); };
    const shaker = (t, g = 1) => { if (on(t)) noise(t, 0.06, 'bandpass', 7000, 7800, g * 0.03, mBus, 1.1, -0.3, -0.3, 0.55); };
    const crash = (t, g = 1) => { if (on(t)) send(noise(t, 1.9, 'highpass', 5200, 7200, g * 0.04, mBus, 0.6, -0.3, 0.3, 0.006), hallM, 0.4); };
    const revCym = (tEnd, len, g = 1) => { if (on(tEnd - len)) send(noise(tEnd - len, len, 'highpass', 3500, 8000, g * 0.05, mBus, 0.6, -0.2, 0.2, 0.96), hallM, 0.5); };
    const clapRoll = (t0, t1, n, g0 = 0.2, g1 = 0.8) => { for (let k = 0; k < n; k++) { const x = k / (n - 1), u = t0 + (t1 - t0) * (1 - Math.pow(1 - x, 1.4)); clap(u, g0 + (g1 - g0) * x); } };

    /* ---------- música ---------- */
    const CH = {
      D:  { b: 38, p: [57, 61, 64, 66], pad: [57, 61, 64, 66], a: [62, 66, 69, 73] }, // Dmaj9
      Bm: { b: 47, p: [54, 57, 61, 62], pad: [54, 57, 62, 66], a: [59, 62, 66, 69] }, // Bm11
      G:  { b: 43, p: [55, 59, 62, 66], pad: [55, 62, 66, 69], a: [59, 62, 66, 69] }, // Gmaj9
      A:  { b: 45, p: [57, 61, 64, 66], pad: [57, 61, 64, 69], a: [61, 64, 69, 71] }, // A6/9
      Em: { b: 40, p: [55, 62, 66, 71], pad: [55, 59, 62, 66], a: [59, 62, 66, 71] }, // Em9
      A9: { b: 45, p: [55, 59, 62, 64], pad: [55, 59, 62, 64], a: [62, 64, 67, 71] }, // A9sus
    };
    const BARS = [[3, 5, 'D'], [5, 7, 'Bm'], [7, 9, 'G'], [9, 11, 'A'], [11, 12, 'Em'], [12, 13, 'A9'], [13, 15, 'D'], [15, 17, 'Bm'],
      [17, 19, 'G'], [19, 21, 'A'], [21, 23, 'D'], [23, 25, 'Bm'], [25, 26, 'G']];
    const chordAt = u => CH[(BARS.find(([a, b]) => u >= a - 1e-6 && u < b - 1e-6) || BARS[BARS.length - 1])[2]];
    const secAt = u => u < 10 ? 'drop' : u < 13 ? 'iso' : u < 16 ? 'sala' : u < 21 ? 'serv' : u < 25 ? 'gal' : 'fill';

    // filtro e nível da música: intro espacial filtrada · vazios de 1 semicolcheia antes do drop (3,0), da sala (13,0) e da nota final (26,0)
    autom(mlpf.frequency, [[0, 600], [2.93, 5000, 'e'], [3.0, 20000, 's'], [10.0, 20000], [10.5, 2400, 'e'], [12.0, 2400], [12.93, 9000, 'e'], [13.0, 20000, 's'],
      [25.0, 20000], [25.93, 6000, 'e'], [26.0, 20000, 's'], [30, 20000]]);
    autom(mlvl.gain, [[0, 1], [2.9, 1], [2.93, 0.12], [2.998, 0.12], [3.0, 1, 's'], [10.0, 1], [10.4, 0.8], [12.5, 0.8], [12.9, 1], [12.94, 0.15], [12.998, 0.15], [13.0, 1, 's'],
      [21.0, 1], [21.3, 0.9], [24.9, 0.9], [25.0, 1], [25.92, 1], [25.95, 0.15], [25.998, 0.15], [26.0, 1, 's'], [30, 1]]);

    // intro espacial (0–3): pad Ré add9 a nascer com filtro a abrir + brilho alto; piano e prato invertidos até ao vazio
    pad(0.1, 2.95, [50, 57, 64, 69], [[0.1, 300], [2.93, 2600, 'e']], 0.03, 1.6, 0.03, 0.6);
    pad(0.8, 2.95, [78, 81, 85], 3200, 0.006, 1.2, 0.03, 0.8);
    revPiano(2.93, 62, 1.2, 0.03); revPiano(2.93, 69, 0.9, 0.022); revCym(2.93, 1.4, 1.1);

    // pads por compasso (secção define brilho e nível)
    BARS.forEach(([a, b, k]) => {
      const s = secAt(a), c = CH[k];
      const cut = { drop: 1800, iso: 1100, sala: [[a, 1600], [b, 3200, 'e']], serv: 2400, gal: 2000, fill: 2000 }[s];
      const g = { drop: 0.016, iso: 0.013, sala: 0.032, serv: 0.016, gal: 0.015, fill: 0.016 }[s];
      pad(a - 0.1, b + (b === 26 ? -0.06 : 0.1), c.pad, cut, g, 0.12, b === 26 ? 0.04 : 0.12);
      if (s === 'sala') roll(a, [38, ...c.p, c.p[3] + 12], 0.82, b - a, 0.9, 0.02);          // sala: acordes abertos e largos
      if (s === 'iso') { bass(a, c.b, b - a - 0.02, 0.09); roll(a, c.p, 0.3, b - a, 0.6, 0.02); }
    });
    if (on(10)) bass(10, CH.A.b, 0.98, 0.09);
    // groove por semicolcheia (3,0 → 26,0)
    for (let u = 3; u < 26 - 1e-6; u += 0.125) {
      const kk = Math.round((u - 3) / 0.125) % 16, s = secAt(u), c = chordAt(u), sw = kk % 2 ? 0.012 : 0;
      // bombo
      if (s === 'drop' || s === 'gal') { if (kk === 0 || kk === 8) kick(u, 1); if (kk === 6) kick(u, 0.6, false); }
      if (s === 'serv') { if (kk % 4 === 0) kick(u, kk % 8 === 0 ? 1 : 0.8, kk % 8 === 0); if (kk === 14) kick(u, 0.45, false); }
      if (s === 'sala') { if (kk === 0 || kk === 8) kick(u, 0.85); }
      if (s === 'fill') { if (kk === 0 || kk === 4) kick(u, 0.9); }
      // clap / snap
      if ((s === 'drop' || s === 'serv' || s === 'gal') && (kk === 4 || kk === 12)) { clap(u + 0.004, s === 'gal' ? 0.85 : 1); fsnap(u + 0.01, 0.5); }
      if (s === 'sala' && (kk === 4 || kk === 12)) fsnap(u + 0.006, 1);
      // hats
      if (s === 'drop' || s === 'gal') hat(u + sw, kk % 4 === 2 ? 1 : 0.35);
      if (s === 'serv') hat(u + sw, kk % 4 === 2 ? 1.1 : 0.5, kk === 14);
      if (s === 'sala') hat(u + sw, kk % 4 === 2 ? 0.9 : 0.25, kk % 4 === 2);
      if (s === 'iso') { const x = (u - 10) / 3; hat(u + sw, 0.2 + 0.6 * x * (kk % 2 ? 0.6 : 1)); }
      if (s === 'iso' || s === 'sala') if (kk % 2) shaker(u + 0.01, 0.8 + 0.3 * rnd(u, 27));
      // baixo com movimento: fundamental, oitava e quinta (semicolcheias sincopadas)
      if (s === 'drop' || s === 'sala' || s === 'serv' || s === 'gal') {
        const BL = { 0: [0, 0.22, 1], 3: [12, 0.1, 0.55], 4: [0, 0.18, 0.8], 7: [7, 0.1, 0.55], 8: [0, 0.22, 0.95], 10: [12, 0.1, 0.6], 11: [0, 0.1, 0.55], 14: [7, 0.2, 0.75] }[kk];
        if (BL) bass(u + sw, c.b + BL[0], BL[1], 0.16 * BL[2] * (s === 'sala' ? 0.85 : 1));
      }
      if (s === 'fill' && kk === 0) bass(u, c.b, 0.85, 0.15);
      // arpejo de guitarra em colcheias (delay ping-pong de colcheia pontuada → sensação de semicolcheias)
      if (kk % 2 === 0 && !(s === 'fill' && kk >= 6)) {
        const pat = [0, 1, 2, 3, 2, 1, 3, 2][(kk / 2) % 8];
        guitar(u, c.a[pat] + (s === 'serv' && kk % 4 === 2 ? 12 : 0), ({ drop: 0.55, iso: 0.42, sala: 0.45, serv: 0.58, gal: 0.5, fill: 0.5 }[s]) * (0.9 + 0.2 * rnd(u, 23)), 0.3, pat % 2 ? 0.35 : -0.15);
      }
      // stabs de piano no "e" do 2 e do 4
      if ((s === 'drop' || s === 'serv' || s === 'gal') && (kk === 6 || kk === 14)) roll(u + sw, c.p.slice(1), 0.36, 0.2, 0.5, 0.006);
    }
    // melodia de piano (sala e fim dos serviços), notas do acorde
    BARS.forEach(([a, b, k]) => { if (!((a >= 13 && a < 16) || (a >= 19 && a < 21))) return; const c = CH[k];
      [[0, 2], [3, 1], [6, 2], [10, 3], [12, 2]].forEach(([st, ix]) => { const t = a + st * 0.125 + (st % 2 ? 0.012 : 0); if (t < b) piano(t, c.a[ix] + 12, 0.3, 0.5, 0.2); }); });
    // pratos e transições
    crash(3.0, 1.1); crash(13.0, 1); crash(16.0, 0.6); crash(21.0, 0.6);
    revCym(12.93, 1.6, 1); clapRoll(12.5, 12.9, 8, 0.15, 0.7);
    revCym(15.98, 0.9, 0.6);
    clapRoll(25.5, 25.9, 8, 0.2, 0.8); revCym(25.92, 1.4, 1);
    // cauda (26–30): pad de Ré e baixo longo por baixo da nota final
    pad(26.0, 30.0, [50, 57, 64, 66], [[26, 2200], [30, 700, 'e']], 0.01, 0.05, 2.8, 0.6);
    if (on(26)) bass(26, 38, 1.6, 0.07);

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
      // TOQUE no ecrã (5,5) e no botão (24,5): ponta do dedo no vidro + "tock" tátil + nota curta afinada (Ré6; 2.º toque Mi6) + háptico
      tap: (t, i = 0, g = 1.8, pan = 0) => {
        if (!on(t)) return; const v = vary(t, 4, 0.02), f = (i % 2 ? 1318.51 : 1174.66) * vary(t, 5, 0.004);
        noise(t, 0.005, 'highpass', 2500 * v, 4200 * v, g * 0.35, sBus, 0.7, pan, pan, 0.2);
        tone(t, 'triangle', 300 * v, 170 * v, 0.03, g * 0.5, sBus, 0.0015, pan);
        send(tone(t + 0.004, 'sine', f, f, 0.14, g * 0.2, sBus, 0.002, pan), roomS, 0.6);
        tone(t + 0.004, 'sine', f * 2, f * 2, 0.04, g * 0.04, sBus, 0.002, pan);
        tone(t, 'sine', 92, 70, 0.05, g * 0.28, sBus, 0.003, pan);
      },
      // swipe da galeria: curto e seco, pan da direita para a esquerda (a galeria avança)
      swipe: (t, i = 0, g = 4) => {
        if (!on(t)) return; const v = vary(t, 15, 0.03), p0 = i % 2 ? 0.45 : 0.55, p1 = -p0;
        send(noise(t, 0.2, 'bandpass', 1500 * v, 4200 * v, g, sBus, 1.6, p0, p1, 0.35, 'p'), roomS, 0.4);
        noise(t, 0.16, 'bandpass', 700 * v, 900 * v, g * 0.35, sBus, 1.2, p0, p1, 0.4, 'p');
      },
      // fibras da lã de rocha: grãos finos (crepitar seco) a acompanhar o travelling L→R + cama de roçar
      fibers: (t0, t1) => {
        if (t1 <= from) return; const L = t1 - t0, n = Math.floor(L * 34);
        for (let k = 0; k < n; k++) {
          const u = t0 + L * (k + rnd(t0, 100 + k)) / n, x = (u - t0) / L, r = rnd(u, 101);
          if (!on(u)) continue;
          const f = 3200 + 5000 * rnd(u, 102), env = Math.sqrt(Math.sin(Math.PI * Math.min(1, Math.max(0, x))));
          noise(u, 0.004 + 0.012 * r, 'bandpass', f, f * 0.9, 0.6 * (0.4 + 0.6 * rnd(u, 103)) * env, sBus, 2.2, -0.7 + 1.4 * x + (rnd(u, 104) - 0.5) * 0.4, -0.7 + 1.4 * x, 0.2);
        }
        bed(t0, t1, 'p', 'bandpass', [[t0, 2600], [t1, 3800, 'e']], 0.9, [[t0, 0], [t0 + 0.6, 0.5], [t1 - 0.5, 0.5], [t1, 0]], -0.6, 0.6, sBus, 1.1);
      },
      // passagem de ar discreta (o travelling): banda larga a varrer L→R
      airPass: (t, d = 2.6, g = 0.5) => {
        bed(t, t + d, 'p', 'bandpass', [[t, 500], [t + d * 0.5, 1250, 'e'], [t + d, 700, 'e']], 0.8, [[t, 0], [t + d * 0.45, g], [t + d, 0]], -0.7, 0.7, sBus, 2.3);
      },
      // veio de luz dourado: brilho agudo estreito L→R + 2 parciais (Ré7/Lá7) na sala — não é um whoosh
      glint: (t, d = 0.7, g = 0.3) => {
        if (!on(t)) return;
        send(noise(t, d, 'bandpass', 6000, 9000, g, sBus, 3, -0.7, 0.7, 0.5), hallS, 0.5);
        [2349.32, 3520].forEach((f, i) => send(tone(t + 0.1 + i * 0.12, 'sine', f, f, 0.9, g * 0.12, sBus, 0.05, -0.3 + 0.6 * i), hallS, 0.8));
      },
      // telemóvel volta / recua (se o vídeo marcar): assentar discreto (baque de feltro + ar grave curto) — regra: sem whoosh
      settle: (t, i = 0, g = 0.28) => {
        if (!on(t)) return; const v = vary(t, 150, 0.04);
        tone(t + 0.12, 'sine', 120 * v, 78 * v, 0.14, g * 0.45, sBus, 0.006);
        noise(t, 0.35, 'lowpass', 500, 220, g * 0.25, sBus, 0.7, i % 2 ? -0.2 : 0.2, 0, 0.6, 'p');
      },
      // 13,0: a música abre na sala — florescer grave suave (impacto #2, sem ataque)
      bloom: (t) => { if (!on(t)) return; tone(t, 'sine', 73.42, 71.5, 1.6, 0.2, sBus, 0.04); send(noise(t, 1.2, 'lowpass', 900, 250, 0.03, sBus, 0.7, -0.3, 0.3, 0.1, 'p'), hallS, 0.5); },
      // 26,0: nota final curta (piano Ré, abafado aos 0,9 s) + harmónico de guitarra Ré6 + linha dourada + florescer (impacto #3)
      finale: (t) => {
        if (!on(t)) return;
        roll(t, [50, 57, 66, 74], 0.45, 0.9, 0.5, 0.012, sBus, hallS, 0.85);
        send(tone(t + 0.04, 'sine', 1174.66, 1174.66, 2.4, 0.04, sBus, 0.004, 0.15), hallS, 1);
        tone(t + 0.04, 'sine', 2349.32, 2349.32, 0.5, 0.006, sBus, 0.004, 0.15);
        send(noise(t, 0.7, 'bandpass', 5000, 9000, 0.03, sBus, 2, -0.6, 0.6, 0.3), hallS, 0.5);
        tone(t, 'sine', 73.42, 72, 1.8, 0.13, sBus, 0.02);
      },
      // ESPAÇO (0 → aterragem): drone subgrave (Ré1 · Ré2 · Lá2) + riser (ruído e serras a subir) + cintilar de estrelas
      espaco: (t0, tl) => {
        const end = tl - 0.07; if (end <= from) return; const s = Math.max(t0, from);
        [[36.71, 0.09], [73.42, 0.03], [110.0, 0.006]].forEach(([f, g]) => {
          const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; const e = ctx.createGain();
          autom(e.gain, [[t0, 0], [t0 + 0.7, g * 0.45], [end - 0.04, g * 1.3], [end, 0]]); o.connect(e); e.connect(sBus); o.start(at(s)); o.stop(at(end + 0.05)); });
        bed(t0 + 0.2, end, 'p', 'bandpass', [[t0 + 0.2, 320], [end, 6200, 'e']], 1.3, [[t0 + 0.2, 0], [t0 + (end - t0) * 0.6, 0.035], [end - 0.02, 0.14], [end, 0]], -0.3, 0.3, sBus, 0.5);
        [-0.3, 0.3].forEach((pn, i) => {
          const o = ctx.createOscillator(); o.type = 'sawtooth'; o.detune.value = i ? 6 : -6; autom(o.frequency, [[t0 + 0.4, 146.83], [end, 293.66, 'e']]);
          const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; autom(lp.frequency, [[t0 + 0.4, 400], [end, 3200, 'e']]);
          const e = ctx.createGain(); autom(e.gain, [[t0 + 0.4, 0], [end - 0.02, 0.014], [end, 0]]); const p = ctx.createStereoPanner(); p.pan.value = pn;
          o.connect(lp); lp.connect(e); e.connect(p); p.connect(sBus); send(p, hallS, 0.3); o.start(at(Math.max(t0 + 0.4, from))); o.stop(at(end + 0.05)); });
        for (let k = 0; k < 16; k++) { const u = t0 + 0.05 + (tl - 0.5 - t0) * rnd(t0, 300 + k); if (!on(u)) continue;
          const f = mtof([86, 88, 90, 93, 95, 98][Math.floor(rnd(u, 301) * 6)]), r = rnd(u, 302);
          send(tone(u, 'sine', f, f, 0.2 + 0.3 * r, 0.012 * (0.4 + 0.6 * rnd(u, 303)), sBus, 0.004, rnd(u, 304) * 1.6 - 0.8), hallS, 0.8); }
      },
      // ÓRBITA (1,0): whoosh ascendente, pan L→R
      orbita: (t, g = 0.45) => {
        if (!on(t)) return;
        send(noise(t, 0.8, 'bandpass', 300, 4000, g, sBus, 1.2, -0.5, 0.3, 0.7, 'p'), roomS, 0.35);
        send(noise(t + 0.01, 0.8, 'bandpass', 330, 3600, g, sBus, 1.2, -0.3, 0.5, 0.7, 'p'), roomS, 0.35);
        noise(t, 0.6, 'lowpass', 200, 700, g * 0.4, sBus, 0.7, 0, 0, 0.6, 'p');
      },
      // NUVENS (1,8–2,6): vento com filtro a abrir + 2 camadas de nuvem (rajadas que passam) + clarão suave
      nuvens: (t0, t1, g = 0.5) => {
        const L = Math.max(0.3, t1 - t0);
        bed(t0, t1 + 0.25, 'p', 'bandpass', [[t0, 350], [t1, 2600, 'e'], [t1 + 0.25, 1800, 'e']], 0.7, [[t0, 0], [t0 + 0.15, 0.45 * g], [t1 - 0.1, 0.6 * g], [t1 + 0.25, 0]], -0.3, 0.3, sBus, 3.3);
        [[0.02, -0.6, 0.6], [0.5, 0.6, -0.6]].forEach(([x, p0, p1]) => { const u = t0 + L * x; if (on(u)) send(noise(u, 0.35, 'lowpass', 500, 4500, 0.5 * g, sBus, 0.7, p0, p1, 0.35, 'p'), roomS, 0.3); });
        const uf = t0 + L * 0.55; if (on(uf)) send(noise(uf, 0.3, 'highpass', 4000, 7000, 0.1 * g, sBus, 0.7, 0, 0, 0.3), hallS, 0.6);
      },
      // ATERRAGEM (3,0 = drop): impacto suave e quente com sub (impacto grave #1), corpo, micro-shake e cauda
      aterragem: (t, g = 1) => {
        if (!on(t)) return;
        tone(t, 'sine', 92, 36, 1.5, 0.55 * g, sBus, 0.006);
        tone(t, 'triangle', 190, 70, 0.14, 0.22 * g, sBus, 0.003);
        send(noise(t, 0.5, 'lowpass', 1600, 140, 0.35 * g, sBus, 0.7, -0.3, 0.3, 0.02, 'p'), roomS, 0.7);
        send(noise(t, 1.8, 'lowpass', 3000, 600, 0.06 * g, sBus, 0.6, -0.5, 0.5, 0.03, 'p'), hallS, 1);
        [0.09, 0.17].forEach((d, i) => tone(t + d, 'sine', 70 - 8 * i, 50, 0.12, 0.12 * g * (1 - 0.4 * i), sBus, 0.004)); // micro-shake
      },
      // ENCAIXE de madeira nos cortes (6,5–10): deslize curto → clack → micro-ressalto; pitch a variar por corte, corpo leve (sem sub)
      encaixe: (t, i = 0, g = 1.15) => {
        if (!on(t - 0.05)) return; const f0 = [520, 585, 470, 640, 545][i % 5] * vary(t, 33, 0.02), pan = [-0.15, 0.15, -0.25, 0.25][i % 4];
        noise(t - 0.05, 0.05, 'bandpass', 900, 1700, 0.05 * g, sBus, 1.5, pan, pan, 0.85);
        X.knock(t, 0.62 * g, f0, pan, 0.45);
        X.knock(t + 0.038, 0.2 * g, f0 * 1.1, pan, 0.45);
        tone(t, 'sine', 160, 85, 0.12, 0.16 * g, sBus, 0.003, pan);
      },
      // POPS dos serviços (16,5 · 17,5 · 18,5): cada um um grau acima (Ré5 → Mi5 → Fá#5), "pop" + corpo de vidro quente + mola
      pop: (t, i = 0, g = 2.2) => {
        if (!on(t)) return; const f = mtof([74, 76, 78, 79, 81, 83][Math.min(i, 5)]), pan = [-0.25, 0, 0.25][i % 3];
        tone(t, 'sine', f * 1.9, f, 0.05, 0.22 * g, sBus, 0.002, pan);
        noise(t, 0.008, 'bandpass', 3500, 3000, 0.12 * g, sBus, 1, pan, pan, 0.2);
        send(tone(t + 0.01, 'sine', f, f, 0.6, 0.12 * g, sBus, 0.004, pan), hallS, 0.5);
        tone(t + 0.01, 'triangle', f * 2, f * 2, 0.25, 0.025 * g, sBus, 0.004, pan);
        tone(t + 0.01, 'sine', f * 2.76, f * 2.76, 0.12, 0.012 * g, sBus, 0.004, pan);
        tone(t, 'sine', f / 2, f / 2 * 0.9, 0.12, 0.08 * g, sBus, 0.004, pan);
        tone(t + 0.09, 'sine', f * 1.3, f, 0.04, 0.05 * g, sBus, 0.002, pan);   // overshoot da mola
      },
      // REGRESSO dos cartões ao ecrã (20,3): whoosh curto a descer e a convergir + "tuck" ao entrar
      regresso: (t, g = 1.5) => {
        if (!on(t)) return;
        send(noise(t, 0.42, 'bandpass', 3200, 500, g, sBus, 1.2, -0.5, 0, 0.4, 'p'), roomS, 0.35);
        send(noise(t + 0.01, 0.42, 'bandpass', 3000, 540, g, sBus, 1.2, 0.5, 0, 0.4, 'p'), roomS, 0.35);
        tone(t + 0.4, 'sine', 130, 85, 0.1, 0.2, sBus, 0.004);
      },
    };

    const { by: C } = resolveCues();
    const g0 = k => (C[k] || []);
    const land = g0('aterragem')[0] ?? 3.0;
    g0('espaco').forEach((t, i) => { if (i === 0 && t < land) X.espaco(t, land); });
    g0('orbita').forEach(t => X.orbita(t));
    g0('nuvens').forEach((t, i) => X.nuvens(t, Math.max(t + 0.3, g0('nuvens-fim')[i] ?? Math.min(t + 0.8, land - 0.1))));
    g0('aterragem').forEach((t, i) => X.aterragem(t, i ? 0.6 : 1));
    g0('toque').forEach((t, i) => X.tap(t, i));
    g0('encaixe').forEach((t, i) => X.encaixe(t, i));
    const luz0 = g0('luz')[0] ?? 13;
    const fibEnd = (i, t, a) => g0('fibras-fim')[i] ?? Math.max(t + 0.5, Math.min(a[i + 1] ?? Infinity, luz0) - 0.1);
    g0('fibras').forEach((t, i, a) => X.fibers(t, fibEnd(i, t, a)));
    const fib1 = g0('fibras').length ? fibEnd(0, g0('fibras')[0], g0('fibras')) : luz0;
    g0('ar').forEach(t => X.airPass(t, Math.max(0.6, Math.min(2.6, fib1 - t - 0.2))));
    g0('luz').forEach(t => X.glint(t));
    X.bloom(13.0);                                                  // impacto grave #2: a música abre na sala (grelha)
    g0('pop').forEach((t, i) => X.pop(t, i));
    g0('regresso').forEach(t => X.regresso(t));
    g0('assentar').forEach((t, i) => X.settle(t, i));
    g0('swipe').forEach((t, i) => X.swipe(t, i));
    g0('final').forEach((t, i) => { if (i === 0) X.finale(t); });   // impacto grave #3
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
