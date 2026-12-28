/* 소리: 실제 악기 녹음(snd/, 모두 CC0)을 음높이에 맞게 골라 울린다.
   녹음을 아직 다 불러오지 못했을 때만 그 자리에서 합성한 소리로 대신한다. 생성형 AI는 쓰지 않는다. */
const PENTA = [0, 2, 4, 7, 9], NAMES = ['도', '레', '미', '솔', '라'];
const rowMidi = r => 48 + 12 * Math.floor(r / 5) + PENTA[((r % 5) + 5) % 5];   // 뮤지두들 앱과 같은 규칙: 도레미솔라 × 세 옥타브
const rowName = r => NAMES[((r % 5) + 5) % 5];
const hz = m => 440 * 2 ** ((m - 69) / 12);
const SNDDIR = document.currentScript && document.currentScript.src ? new URL('../snd/', document.currentScript.src).href : 'snd/';

const Snd = (() => {
  let ctx, G, muted = false;
  /* 작은 공연장의 울림: 벽에서 먼저 돌아오는 메아리 몇 개, 그다음 높은 소리부터 사그라드는 여운 */
  function impulse(c) {
    const sr = c.sampleRate, n = Math.floor(sr * 2.3), b = c.createBuffer(2, n, sr), pre = Math.floor(sr * .014), T = [[.0113, .5], [.0187, .42], [.0251, .36], [.0332, .3], [.0417, .25], [.0529, .2], [.0668, .16], [.0821, .12]];
    for (let k = 0; k < 2; k++) {
      const d = b.getChannelData(k), r = rng(91 + k), fall = Math.exp(-6.9 / (2.15 * sr)), dull = Math.exp(-1 / (.4 * sr)); let lo = 0, md = 0, e = 1, a = .7;
      for (let i = pre; i < n; i++) { const w = r() * 2 - 1, t = (i - pre) / sr; lo += (w - lo) * .03; md += (w - md) * (.07 + a); a *= dull; d[i] = (md * .8 + lo * 1.5) * e * Math.min(1, .25 + t / .05) * .4; e *= fall; }
      T.forEach(([t, v], q) => { const i = Math.floor((t * (k ? 1.063 : .97) + .003) * sr), g = v * ((q + k) % 2 ? .62 : 1) * 1.5; d[i] += g; d[i + 1] += g * .7; d[i + 2] += g * .35; });
      const f = Math.floor(sr * .25); for (let i = 0; i < f; i++) d[n - 1 - i] *= i / f;
    }
    return b;
  }
  function graph(c, dest) {
    const g = { c, last: new Map() }; g.main = c.createGain(); g.main.gain.value = 1.62; g.comp = c.createDynamicsCompressor();
    g.comp.threshold.value = -14; g.comp.knee.value = 12; g.comp.ratio.value = 3.2; g.comp.attack.value = .006; g.comp.release.value = .22;
    /* 마지막 천장: 큰 소리도 찢어지지 않게 부드럽게 눌러 담는다 */
    g.lim = c.createWaveShaper(); const K = new Float32Array(4097); for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 2, a = Math.abs(x); K[i] = Math.sign(x) * (a < .62 ? a : .62 + .34 * Math.tanh((a - .62) / .34)); } g.lim.curve = K; g.lim.oversample = '2x'; const h1 = c.createGain(); h1.gain.value = .5;
    g.out = c.createGain(); g.main.connect(g.comp).connect(h1).connect(g.lim).connect(g.out).connect(dest || c.destination);
    const cv = c.createConvolver(); cv.buffer = impulse(c); g.rev = c.createGain(); const wet = c.createGain(), cut = c.createBiquadFilter(); cut.type = 'highpass'; cut.frequency.value = 140; wet.gain.value = .8; g.rev.connect(cut).connect(cv).connect(wet).connect(g.main);
    const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0), r = rng(5); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; g.noise = n;
    const wave = (a) => { const re = new Float32Array(a.length + 1), im = new Float32Array(a.length + 1); a.forEach((v, i) => im[i + 1] = v); return c.createPeriodicWave(re, im); };
    g.w = { piano: wave([1, .52, .3, .22, .1, .08, .05, .03, .02]), horn: wave([1, .7, .5, .32, .2, .1, .05]), reed: wave([1, .16, .22, .05, .04]), harp: wave([1, .32, .12, .06, .02]) };
    return bus(g, 1);
  }
  /* 묶음 출력: 한 번에 줄이거나 끌 수 있는 작은 믹서 */
  function bus(g, v = 1) { const b = Object.create(g); b.at = v; b.strips = {}; b.dry = g.c.createGain(); b.wet = g.c.createGain(); b.dry.gain.value = b.wet.gain.value = v; b.dry.connect(g.dry || g.main); b.wet.connect(g.wet || g.rev); b.level = (x, tc = .04) => { b.at = x; const t = g.c.currentTime; for (const n of [b.dry, b.wet]) n.gain.setTargetAtTime(x, t, tc); }; b.kill = () => { b.level(0, .05); setTimeout(() => { b.dry.disconnect(); b.wet.disconnect(); }, 700); }; return b; }
  function init() {
    if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { } ctx = new A({ latencyHint: 'interactive' }); G = graph(ctx); G.out.gain.value = muted ? 0 : 1; }
    if (!Bank.ok) Bank.load();                                              // 못 받은 묶음이 있으면 다음 손길에 다시 받아 본다
    if (ctx.state !== 'running') ctx.resume().catch(() => { }); return ctx;
  }
  const now = () => ctx ? ctx.currentTime : performance.now() / 1000;
  const lag = () => ctx ? Math.min(.25, (ctx.outputLatency || ctx.baseLatency || 0)) : 0;

  /* ── 녹음 불러오기. 자주 쓰는 묶음부터 하나씩 ── */
  const Bank = {
    z: {}, P: null, job: null, got: new Set(),
    grab: u => new Promise((ok, no) => { const x = new XMLHttpRequest(); x.open('GET', u); x.responseType = 'arraybuffer'; x.onload = () => x.response && x.response.byteLength > 999 && (x.status === 200 || !x.status) ? ok(x.response) : no(new Error('snd ' + x.status)); x.onerror = () => no(new Error('snd')); x.send(); }),
    async get(f) {
      let ab; if (window.SND && SND[f]) { const s = atob(SND[f]), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); ab = a.buffer; } else ab = await this.grab(`${SNDDIR}${f}.mp3`);
      const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = new O(1, 8, 44100), b = await new Promise((ok, no) => { const p = c.decodeAudioData(ab, ok, no); if (p && p.catch) p.catch(no); });
      /* mp3 앞에 붙는 빈 시간은 브라우저마다 다르다. 맨 앞 .051초에 넣어 둔 표시음의 자리로 잰다 */
      const d = b.getChannelData(0), N = Math.floor(b.sampleRate * .148); let at = 0, pk = 0; for (let i = 0; i < N; i++) { const v = Math.abs(d[i]); if (v > pk) { pk = v; at = i; } } const off = pk > .15 ? at / b.sampleRate - .051 : 0;
      for (const k in BANK[f]) if (k === 'perc') this.P = { b, off, z: BANK[f][k] }; else this.z[k] = { b, off, ...BANK[f][k] };
    },
    load() { return this.job || (this.job = (async () => { let all = true; for (const f of ['pluck', 'solo', 'perc', 'piano', 'strings']) { let ok = this.got.has(f); for (let i = 0; i < 3 && !ok; i++) try { await this.get(f); this.got.add(f); ok = true; } catch (e) { await wait(1200 * (i + 1)); } all = all && ok; } this.ok = all; if (!all) this.job = null; return all; })()); },
  };

  /* ── 녹음 악기의 자리와 성격 ──
     v 크기 · pan 앉은 자리 · wet 울림 · lo 여리게 칠 때 남는 밝기(Hz) · rel 떼고 나서 사라지는 빠르기 · ring 뗄 때까지 저절로 울림 */
  const KIT = {
    mallet: { v: 1.05, pan: .12, wet: .3, lo: 3200, ring: 1 }, flute: { v: .8, pan: -.12, wet: .42, lo: 3600, rel: .055 }, piano: { v: 1.12, pan: 0, wet: .2, lo: 1500, rel: .085 }, horn: { v: .8, pan: .2, wet: .5, lo: 1300, rel: .075 }, violin: { v: .88, pan: -.2, wet: .42, lo: 2600, rel: .07 }, vpizz: { v: 1, pan: -.2, wet: .36, lo: 2600, ring: 1 },
    strings: { v: .78, pan: 0, wet: .46, lo: 1500, rel: .2 }, pizz: { v: 1.05, pan: .1, wet: .34, lo: 1700, ring: .8 }, harp: { v: .95, pan: -.34, wet: .4, lo: 2600, ring: .8 }, glock: { v: .62, pan: .3, wet: .44, lo: 6000, ring: 1.5 }, timp: { v: 1.1, pan: .15, wet: .36, lo: 900, ring: 1.4 },
  };
  function strip(g, k, p) {
    const x = clamp((KIT[k] ? KIT[k].pan : 0) + p, -1, 1), id = k + Math.round(x * 20); if (g.strips[id]) return g.strips[id]; const c = g.c, i = c.createGain(), s = c.createGain(); s.gain.value = KIT[k] ? KIT[k].wet : .24; let o = i; try { const q = c.createStereoPanner(); q.pan.value = x; i.connect(q); o = q; } catch (e) { } o.connect(g.dry); o.connect(s).connect(g.wet); return g.strips[id] = i;
  }
  /* 지금 크기에서 그대로 사그라들게 멈춘다. 갑자기 0이 되면 딱 소리가 난다 */
  const hush = (q, t, tau = .035) => {
    if (q.off && q.off <= t) return; q.off = t; const v = q.pk == null ? null : t <= q.st ? 0 : t < q.st + q.fi ? q.pk * (t - q.st) / q.fi : t <= q.te ? q.pk : q.pk * Math.exp(-(t - q.te) / q.rel);
    try { if (v === 0) { q.a.gain.cancelScheduledValues(0); q.a.gain.setValueAtTime(0, t); q.s.stop(t); return; } q.a.gain.cancelScheduledValues(t); if (v != null) q.a.gain[t < q.st + q.fi ? 'linearRampToValueAtTime' : 'setValueAtTime'](v, t); q.a.gain.setTargetAtTime(0, t, tau); q.s.stop(t + tau * 9); } catch (e) { }
  };
  const NONE = { stop() { } }, live64 = [];
  /* 한 음 울리기. leg: 앞 음에서 이어 부르듯 · soft: 부풀듯 부드럽게 시작 · over: 같은 음이 이어져도 앞 활을 끊지 않고 넘긴다 · cut: 이 시각에 손으로 줄을 막는다 */
  function ring(g, k, m, t, d, v, p = 0, o = {}) {
    const B = Bank.z[k], K = KIT[k]; if (!B) return null; const c = g.c, now = c.currentTime; let z = B.z[0]; for (const q of B.z) if (Math.abs(q[0] - m) < Math.abs(z[0] - m)) z = q;
    const [zm, at, len, lead, ls, le] = z, r = 2 ** ((m - zm) / 12), loop = ls != null, skip = o.leg ? lead + .04 : 0; let off = skip, st = t - Math.max(0, lead - skip) / r; if (st < now) { if (lead > .006) off = Math.max(off, Math.min(lead * .92, off + (now - st) * r)); st = now; }
    const a = c.createGain(), s = c.createBufferSource(), pk = v ** 1.2 * B.g * K.v, fi = o.soft || (o.leg ? .045 : off > .003 ? .007 : .0012), end = st + (len - off) / r; s.buffer = B.b; s.playbackRate.value = r; let to = strip(g, k, p);
    if (v < .8) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .3; f.frequency.value = Math.min(15000, K.lo * 2 ** (v * 4) * (1 + (m - 60) * .012)); f.connect(to); to = f; } s.connect(a).connect(to);
    a.gain.setValueAtTime(0, st); a.gain.linearRampToValueAtTime(pk, st + fi); if (loop) { s.loop = true; s.loopStart = B.off + at + ls; s.loopEnd = B.off + at + le; s.start(st, B.off + at + off); } else s.start(st, B.off + at + off, Math.max(.02, len - off));
    const te = Math.max(st + fi + .01, K.ring ? Math.min(t + Math.max(d, K.ring), o.cut || 1e9) : t + d), rel = K.ring ? .16 : K.rel * (o.rel || 1); if (loop || te < end) { a.gain.setTargetAtTime(0, te, rel); if (loop || te + rel * 8 < end) s.stop(te + rel * 8); }
    /* 같은 악기로 같은 음을 다시 울리면 앞의 울림을 거둔다: 겹쳐 웅웅거리지 않게 */
    const q = { a, s, st, fi, pk, te, rel, off: 0, stop(f = .035, w) { hush(q, Math.max(c.currentTime, w || 0), f); } }; if (!o.over) { const id = k + m, b = g.last.get(id); if (b && b.st <= st + .001) hush(b, Math.max(now, st - .004), .03); g.last.set(id, q); }
    if (c === ctx) { live64.push(q); s.onended = () => { const i = live64.indexOf(q); if (i >= 0) live64.splice(i, 1); }; if (live64.length > 72) hush(live64.shift(), now, .05); }
    return q;
  }
  /* 타악 한 번 */
  function beat(g, k, t, v, p = 0) { const P = Bank.P, z = P && P.z[k]; if (!z) return null; const c = g.c, a = c.createGain(), s = c.createBufferSource(); s.buffer = P.b; a.gain.value = v ** 1.2 * 10 ** (z[3] / 20) * .8; s.connect(a).connect(strip(g, 'perc', p)); s.start(Math.max(t - z[2], c.currentTime), P.off + z[0], z[1]); const q = { a, s, off: 0, stop(f = .05, w) { hush(q, Math.max(c.currentTime, w || 0), f); } }; return q; }

  /* ── 합성음: 녹음이 아직 없을 때 대신 ── */
  function amp(g, v, wet, pan) { const a = g.c.createGain(); a.gain.value = 0; let o = a; if (pan) { try { const p = g.c.createStereoPanner(); p.pan.value = pan; a.connect(p); o = p; } catch (e) { } } o.connect(g.dry); if (wet) { const s = g.c.createGain(); s.gain.value = wet; o.connect(s).connect(g.wet); } return a; }
  function osc(g, type, f, t, end, to, det = 0) { const o = g.c.createOscillator(); if (typeof type === 'string') o.type = type; else o.setPeriodicWave(type); o.frequency.setValueAtTime(f, t); if (det) o.detune.value = det; o.connect(to); o.start(t); o.stop(end); return o; }
  function hiss(g, t, end, to, rate = 1) { const s = g.c.createBufferSource(); s.buffer = g.noise; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(t, (t * 7.3) % 1.7); s.stop(end); return s; }
  function filt(g, type, f, q, to) { const b = g.c.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; b.connect(to); return b; }
  const I0 = {
    tomato(g, m, t, d, v, p) {                    // 실로폰: 길게 그리면 또르르 구른다
      const hit = (t, v) => { const f = hz(m), dc = clamp(1.5 - (m - 48) * .022, .5, 1.5), a = amp(g, v, .34, p); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v * .62, t + .003); a.gain.exponentialRampToValueAtTime(.0008, t + dc); osc(g, 'sine', f, t, t + dc + .02, a);
        const b = amp(g, v, .2, p); b.gain.setValueAtTime(v * .2, t); b.gain.exponentialRampToValueAtTime(.0006, t + .2); osc(g, 'sine', f * 3.98, t, t + .22, b); const k = amp(g, v, 0, p); k.gain.setValueAtTime(v * .09, t); k.gain.exponentialRampToValueAtTime(.0005, t + .05); osc(g, 'triangle', f * 9.1, t, t + .06, k); };
      hit(t, v); if (d > .52) for (let q = .22, i = 0; q < d - .06; q += .105, i++) hit(t + q, v * (.42 + .2 * q / d) * (i % 2 ? .86 : 1));
    },
    carrot(g, m, t, d, v, p) {                    // 플루트
      const f = hz(m), e = t + d + .16, a = amp(g, v, .42, p), L = filt(g, 'lowpass', Math.min(7000, f * 5), .3, a); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v * .4, t + .045); a.gain.setTargetAtTime(v * .33, t + .06, .12); a.gain.setValueAtTime(v * .33, t + Math.max(.07, d - .03)); a.gain.setTargetAtTime(0, t + Math.max(.07, d - .03), .045);
      const o = osc(g, g.w.reed, f, t, e, L); if (d > .4) { const l = g.c.createOscillator(), q = g.c.createGain(); l.frequency.value = 5.1; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(f * .0055, t + .5); l.connect(q).connect(o.frequency); l.start(t); l.stop(e); }
      const n = g.c.createGain(); n.gain.setValueAtTime(.16, t); n.gain.setTargetAtTime(.035, t + .02, .04); n.connect(a); hiss(g, t, e, filt(g, 'bandpass', Math.min(8000, f * 2.6), 1.4, n));
    },
    potato(g, m, t, d, v, p) {                    // 피아노
      const f = hz(m), dc = clamp(2.6 - (m - 48) * .035, 1, 2.6), e = Math.min(t + dc, t + d + .5), a = amp(g, v, .26, p), L = filt(g, 'lowpass', 900, .2, a); L.frequency.setValueAtTime(Math.min(9000, f * (4 + v * 6)), t); L.frequency.exponentialRampToValueAtTime(Math.min(5000, f * 2.6), t + .5);
      a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v * .6, t + .004); a.gain.setTargetAtTime(v * .24, t + .01, .16); a.gain.setTargetAtTime(0, t + Math.max(.1, d - .02), d > .6 ? .28 : .13); osc(g, g.w.piano, f, t, e, L, -2); osc(g, g.w.piano, f * 1.0008, t, e, L, 3);
      const k = amp(g, v, 0, p); k.gain.setValueAtTime(v * .16, t); k.gain.exponentialRampToValueAtTime(.0005, t + .035); hiss(g, t, t + .04, filt(g, 'lowpass', 1500, 0, k));
    },
    onion(g, m, t, d, v, p) {                     // 호른
      const f = hz(m), e = t + d + .22, a = amp(g, v, .5, p), L = filt(g, 'lowpass', f * 1.4, .6, a); L.frequency.setValueAtTime(f * 1.3, t); L.frequency.linearRampToValueAtTime(Math.min(4200, f * 3.6), t + .09); L.frequency.setTargetAtTime(Math.min(3200, f * 2.5), t + .1, .15);
      a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v * .3, t + .055); a.gain.setTargetAtTime(v * .25, t + .07, .1); a.gain.setTargetAtTime(0, t + Math.max(.09, d - .03), .06); osc(g, g.w.horn, f, t, e, L, -4); osc(g, g.w.horn, f, t, e, L, 4);
    },
    garlic(g, m, t, d, v, p) {                    // 바이올린: 짧은 점은 피치카토
      const f = hz(m); if (d < .3) { const a = amp(g, v, .32, p), L = filt(g, 'lowpass', f * 6, .5, a); L.frequency.setValueAtTime(Math.min(8000, f * 7), t); L.frequency.exponentialRampToValueAtTime(f * 1.6, t + .16); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v * .55, t + .004); a.gain.exponentialRampToValueAtTime(.0008, t + .42); osc(g, 'sawtooth', f, t, t + .45, L); osc(g, 'triangle', f, t, t + .45, L); return; }
      const e = t + d + .3, a = amp(g, v, .5, p), K = filt(g, 'peaking', 1100, .8, a); K.gain.value = 5; const L = filt(g, 'lowpass', Math.min(5200, f * 5.5), .4, K); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v * .23, t + .085); a.gain.setTargetAtTime(v * .27, t + .1, .3); a.gain.setTargetAtTime(0, t + Math.max(.1, d - .03), .075);
      const l = g.c.createOscillator(), q = g.c.createGain(); l.frequency.value = 5.6; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(f * .006, t + .35); l.connect(q); l.start(t); l.stop(e); for (const k of [-6, 5]) { const o = osc(g, 'sawtooth', f, t, e, L, k); q.connect(o.frequency); }
    },
    /* 반주 악기 */
    harp(g, m, t, d, v, p) { const f = hz(m), a = amp(g, v, .4, p), dc = 1.5; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v * .4, t + .004); a.gain.exponentialRampToValueAtTime(.0006, t + dc); osc(g, g.w.harp, f, t, t + dc + .02, filt(g, 'lowpass', Math.min(6000, f * 5), 0, a)); },
    pad(g, m, t, d, v, p) { const f = hz(m), e = t + d + .9, a = amp(g, v, .5, p), L = filt(g, 'lowpass', 900, 0, a); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v * .16, t + Math.min(.5, d * .4)); a.gain.setValueAtTime(v * .16, t + d); a.gain.setTargetAtTime(0, t + d, .25); osc(g, 'sawtooth', f, t, e, L, -7); osc(g, 'triangle', f, t, e, L, 6); },
    bass(g, m, t, d, v, p) { const f = hz(m), a = amp(g, v, .08, p); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v * .62, t + .012); a.gain.setTargetAtTime(v * .28, t + .02, .2); a.gain.setTargetAtTime(0, t + d * .85, .09); osc(g, 'sine', f, t, t + d + .5, a); const b = amp(g, v, 0, p); b.gain.setValueAtTime(v * .16, t); b.gain.exponentialRampToValueAtTime(.0008, t + .3); osc(g, 'triangle', f * 2, t, t + .32, b); },
    bell(g, m, t, d, v, p) { const f = hz(m); for (const [k, q, dc] of [[1, .34, 1.1], [2.76, .12, .5], [5.4, .05, .22]]) { const a = amp(g, v, .5, p); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v * q, t + .002); a.gain.exponentialRampToValueAtTime(.0004, t + dc); osc(g, 'sine', f * k, t, t + dc + .02, a); } },
  };
  const P0 = {
    kung(g, t, v = 1) { const a = amp(g, v, .16); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v * .95, t + .004); a.gain.exponentialRampToValueAtTime(.0008, t + .42); const o = osc(g, 'sine', 150, t, t + .45, a); o.frequency.exponentialRampToValueAtTime(58, t + .11); const k = amp(g, v, .05); k.gain.setValueAtTime(v * .3, t); k.gain.exponentialRampToValueAtTime(.0006, t + .03); hiss(g, t, t + .04, filt(g, 'lowpass', 1200, 0, k)); },
    jjak(g, t, v = 1) { const a = amp(g, v, .22); a.gain.setValueAtTime(v * .5, t); a.gain.exponentialRampToValueAtTime(.0006, t + .15); hiss(g, t, t + .17, filt(g, 'bandpass', 2300, .7, a)); const b = amp(g, v, .1); b.gain.setValueAtTime(v * .42, t); b.gain.exponentialRampToValueAtTime(.0006, t + .1); const o = osc(g, 'triangle', 260, t, t + .12, b); o.frequency.exponentialRampToValueAtTime(180, t + .06); },
    chaeng(g, t, v = 1) { const a = amp(g, v, .4), H = filt(g, 'highpass', 4200, 0, a); a.gain.setValueAtTime(v * .42, t); a.gain.setTargetAtTime(v * .18, t + .01, .1); a.gain.exponentialRampToValueAtTime(.0008, t + 1.9); hiss(g, t, t + 1.95, H); for (const f of [2093, 3322, 4187, 5588, 6711]) { const b = amp(g, v, .3); b.gain.setValueAtTime(v * .028, t); b.gain.exponentialRampToValueAtTime(.0004, t + 1.4); osc(g, 'square', f, t, t + 1.45, b); } },
    shake(g, t, v = 1) { const a = amp(g, v, .08); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v * .14, t + .012); a.gain.exponentialRampToValueAtTime(.0005, t + .075); hiss(g, t, t + .09, filt(g, 'highpass', 6200, 0, a)); },
    deok(g, t, v = 1) { const a = amp(g, v, .2); a.gain.setValueAtTime(v * .42, t); a.gain.exponentialRampToValueAtTime(.0006, t + .085); hiss(g, t, t + .1, filt(g, 'bandpass', 1500, 1.6, a)); const b = amp(g, v, .12); b.gain.setValueAtTime(v * .34, t); b.gain.exponentialRampToValueAtTime(.0006, t + .13); osc(g, 'triangle', 410, t, t + .14, b); },
    gung(g, t, v = 1) { const a = amp(g, v, .22); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v * .8, t + .006); a.gain.exponentialRampToValueAtTime(.0008, t + .5); const o = osc(g, 'sine', 118, t, t + .52, a); o.frequency.exponentialRampToValueAtTime(84, t + .16); },
    wood(g, t, v = 1) { const a = amp(g, v, .14); a.gain.setValueAtTime(v * .3, t); a.gain.exponentialRampToValueAtTime(.0006, t + .06); const o = osc(g, 'triangle', 1050, t, t + .07, a); o.frequency.exponentialRampToValueAtTime(720, t + .03); },
  };

  /* ── 연주 ── */
  const many = L => ({ stop(f, w) { L.forEach(q => q && q.stop(f, w)); } });
  const PLAY = {
    tomato(g, m, t, d, v, p, o) { if (!Bank.z.mallet) return null; const L = [ring(g, 'mallet', m, t, d, v, p)]; if (d > .52) for (let q = .24, i = 0; q < d - .05; q += .108, i++) L.push(ring(g, 'mallet', m, t + q + (i % 3 - 1) * .004, .1, v * (.42 + .16 * q / d) * (i % 2 ? .86 : 1), p + (i % 2 ? .05 : -.05))); return many(L); },      // 실로폰: 길게 그리면 두 채로 또르르 굴린다
    carrot: (g, m, t, d, v, p, o) => ring(g, 'flute', m, t, d, v, p, o),
    potato: (g, m, t, d, v, p, o) => ring(g, 'piano', m, t, Math.max(.1, d), v, p, o),
    onion: (g, m, t, d, v, p, o) => ring(g, 'horn', m, t, d, v, p, o),
    garlic: (g, m, t, d, v, p, o) => d < .3 && !(o && o.leg) ? ring(g, 'vpizz', m, t, d, v, p) : ring(g, 'violin', m, t, d, v, p, o),      // 바이올린: 짧은 점은 손가락으로 뜯는다
    bell: (g, m, t, d, v, p, o) => ring(g, m > 71 ? 'glock' : 'harp', m, t, d, v, p, o),
  };
  const SUB = { strings: 'pad', pizz: 'harp', timp: 'bass', mallet: 'tomato', flute: 'carrot', piano: 'potato', horn: 'onion', violin: 'garlic', vpizz: 'garlic', glock: 'bell' };
  /* 음 하나. 돌려주는 stop()으로 중간에 멈출 수 있다 */
  function note(g, inst, m, t, d, v = .8, p = 0, o) { t = Math.max(t, g.c.currentTime); const q = PLAY[inst] ? PLAY[inst](g, m, t, d, v, p, o) : ring(g, inst, m, t, d, v, p, o); if (q) return q; const f = I0[inst] || I0[SUB[inst]]; if (!f) return NONE; const b = synth(g); f(b, m, t, d, v, p); return { stop(f, w) { b.stop(f, w); } }; }
  /* 합성음은 녹음과 크기를 맞춘 묶음에 담는다. 한 음씩 멈출 수 있게 음마다 새로 만든다 */
  function synth(g) { const b = bus(g, .32); b.stop = (f = .035, w) => { const t = Math.max(g.c.currentTime, w || 0); for (const n of [b.dry, b.wet]) n.gain.setTargetAtTime(0, t, f); }; return b; }
  const HIT = { kung: 'bd', jjak: 'sn', wood: 'w1', chaeng: 'cy' };
  function perc(g, k, t, v = 1, p = 0) { const n = k === 'chaeng' && v > .65 ? 'cyf' : HIT[k] || k, q = beat(g, n, t, v, p); if (q) return q; if (P0[k]) P0[k](synth(g), Math.max(t, g.c.currentTime), v); return NONE; }

  /* 건반: 누르고 있는 동안 울리고 떼면 멎는다. least: 짧게 톡 쳐도 이만큼은 울린다 */
  function key(m, v = .8, least = .35, p = 0) {
    if (!init()) return NONE; const t = now(), q = ring(G, 'piano', m, t, 30, v, p); if (!q) return note(G, 'potato', m, t, Math.max(.6, least), v, p);
    let off = false; return { stop() { if (off) return; off = true; q.stop(.085, t + least); } };
  }

  /* ── 그리는 동안 나는 소리: 높이가 바뀌면 이어 부르듯 넘어간다 ── */
  function live(inst, v = .62) {
    if (!init()) return { to() { }, stop() { } }; const k = { carrot: 'flute', onion: 'horn', garlic: 'violin' }[inst]; let row = null, cur = null;
    if (!k) return { to(r) { if (r !== row) { row = r; note(G, inst, rowMidi(r), now(), .3, v * 1.2); } }, stop() { } }; if (!Bank.z[k]) return live0(inst);
    return { to(r) { if (r === row) return; const q = ring(G, k, rowMidi(r), now(), 60, v, 0, cur ? { leg: 1 } : {}); if (cur) cur.stop(.04); cur = q; row = r; }, stop() { if (cur) cur.stop(.075); cur = null; } };
  }
  function live0(inst) {
    let row = null; const g = bus(G, .32);
    const c = ctx, a = amp(g, 1, .4), L = filt(g, 'lowpass', inst === 'carrot' ? 3600 : 2200, .3, a), os = inst === 'carrot' ? [[G.w.reed, 0]] : inst === 'onion' ? [[G.w.horn, -4], [G.w.horn, 4]] : [['sawtooth', -6], ['sawtooth', 5]], N = []; const lv = { carrot: .3, onion: .2, garlic: .15 }[inst];
    return {
      to(r) { if (r === row) return; const f = hz(rowMidi(r)), t = c.currentTime; if (row == null) { for (const [w, dt] of os) { const o = c.createOscillator(); typeof w === 'string' ? o.type = w : o.setPeriodicWave(w); o.detune.value = dt; o.frequency.value = f; o.connect(L); o.start(); N.push(o); } a.gain.setTargetAtTime(lv, t, .02); } else for (const o of N) o.frequency.setTargetAtTime(f, t, .014); row = r; },
      stop() { const t = c.currentTime; a.gain.cancelScheduledValues(t); a.gain.setTargetAtTime(0, t, .05); N.forEach(o => o.stop(t + .5)); setTimeout(() => { g.dry.disconnect(); g.wet.disconnect(); }, 2200); },
    };
  }
  /* ── 효과음 ── */
  const FX = {
    tap: g => perc(g, 'wood', now(), .3), pop: (g, r = 8) => note(g, 'bell', rowMidi(r) + 12, now(), .3, .62), blip: (g, r = 7) => note(g, 'harp', rowMidi(r) + 12, now(), .3, .55),
    sew: g => { const t = now(); perc(g, 'w2', t, .18); note(g, 'pizz', 67, t, .2, .24); note(g, 'pizz', 72, t + .08, .2, .28); },
    page: g => { const t = now(), a = amp(g, 1, .2), f = filt(g, 'bandpass', 900, .8, a); f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(4200, t + .2); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.1, t + .05); a.gain.exponentialRampToValueAtTime(.0008, t + .26); hiss(g, t, t + .3, f); },
    yay: g => { const t = now();[5, 6, 7, 8, 9, 10, 11, 12, 13, 14].forEach((r, i) => note(g, 'harp', rowMidi(r) + 12, t + i * .042, .5, .3 + i * .02)); [10, 12, 13].forEach((r, i) => note(g, 'bell', rowMidi(r) + 12, t + .44 + i * .07, .6, .42)); [48, 55, 64, 72].forEach((m, i) => note(g, 'strings', m, t + .42, .8, .3, (i - 1.5) * .25, { soft: .06, rel: 1.6 })); },
    spark: g => { const t = now(), r = Math.random; const L = [72, 76, 79, 84, 88, 91], k = Math.floor(r() * 6); for (let i = 0; i < 6; i++) note(g, 'bell', L[(k + i * 5) % 6], t + i * .06, .3, .24 + r() * .16); },
    grow: g => { const t = now();[5, 6, 7, 8, 9, 10].forEach((r, i) => note(g, 'harp', rowMidi(r) + 12, t + i * .055, .5, .32)); }, no: g => note(g, 'pizz', 48, now(), .2, .22),
    fly: g => { const t = now(), r = rng(8); for (let i = 0; i < 9; i++) { const s = t + i * .07 + r() * .05, f = 2300 + r() * 1200, a = amp(g, 1, .3, r() * 1.4 - .7); a.gain.setValueAtTime(0, s); a.gain.linearRampToValueAtTime(.09, s + .012); a.gain.exponentialRampToValueAtTime(.0005, s + .1); const o = osc(g, 'sine', f, s, s + .12, a); o.frequency.exponentialRampToValueAtTime(f * 1.5, s + .05); o.frequency.exponentialRampToValueAtTime(f * .9, s + .1); } for (let i = 0; i < 16; i++) { const s = t + i * .055, a = amp(g, 1, .1); a.gain.setValueAtTime(.12 * (1 - i / 17), s); a.gain.exponentialRampToValueAtTime(.0006, s + .04); hiss(g, s, s + .05, filt(g, 'bandpass', 900, .6, a)); } },
    clap: g => { if (!beat(g, 'clap', now(), .5)) clap0(g); },
  };
  const clap0 = g => { const t = now(), r = rng(77); for (let i = 0; i < 130; i++) { const s = t + Math.pow(r(), 1.25) * 3.1, v = .16 * (1 - (s - t) / 3.6), a = amp(g, 1, .25, r() * 1.6 - .8); a.gain.setValueAtTime(v, s); a.gain.exponentialRampToValueAtTime(.0006, s + .035 + r() * .03); hiss(g, s, s + .08, filt(g, 'bandpass', 900 + r() * 1500, 1.1, a), .9 + r() * .3); } };
  const fx = (k, a) => { if (init()) FX[k](G, a); };
  /* 비, 바람 같은 바탕 소리 */
  function ambience(kind) { if (!init()) return { level() { }, stop() { } }; const c = ctx, a = c.createGain(); a.gain.value = 0; a.connect(G.main); const s = c.createBufferSource(); s.buffer = G.noise; s.loop = true; const f = c.createBiquadFilter(); if (kind === 'rain') { f.type = 'highpass'; f.frequency.value = 2600; const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = 7200; s.connect(f).connect(q).connect(a); } else { f.type = 'lowpass'; f.frequency.value = 480; const l = c.createOscillator(), q = c.createGain(); l.frequency.value = .14; q.gain.value = 260; l.connect(q).connect(f.frequency); l.start(); s.connect(f).connect(a); } s.start(); return { level(v) { a.gain.setTargetAtTime(v * (kind === 'rain' ? .3 : 1), c.currentTime, .35); }, stop() { a.gain.setTargetAtTime(0, c.currentTime, .12); setTimeout(() => { try { s.stop(); } catch (e) { } a.disconnect(); }, 900); } }; }

  return {
    init, graph, bus, note, perc, live, key, Bank, fx, ambience, now, lag, get G() { return G; }, get ctx() { return ctx; }, get muted() { return muted; },
    mute(v) { muted = v; if (G) G.out.gain.setTargetAtTime(v ? 0 : 1, ctx.currentTime, .02); },
    heard: () => now() - lag(),
  };
})();
