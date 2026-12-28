/* 반주: 그림에서 나온 가락과 부딪히지 않는 화음을 고르고, 작은 관현악단이 장면마다 다르게 받쳐 준다 */
const Band = (() => {
  const CH = { C: [0, 4, 7], Am: [9, 0, 4], F: [5, 9, 0], G: [7, 11, 2], Dm: [2, 5, 9], Em: [4, 7, 11] }, KEYS = Object.keys(CH);
  const ROOT = { C: 36, Am: 45, F: 41, G: 43, Dm: 38, Em: 40 }, THIRD = { C: 40, G: 35, F: 45 };                    // 낮은 음. THIRD는 자리바꿈
  const GO = new Set('C>F C>G C>Am C>Dm C>Em F>C F>G F>Dm F>Am G>C G>Am G>Em Am>F Am>Dm Am>G Am>Em Am>C Dm>G Dm>Am Dm>F Em>Am Em>F Em>C'.split(' '));    // 자연스러운 움직임
  /* p: 마디마다 기본 화음(빗금은 마디 안에서 바뀜) · no: 이 장면에서 덜 쓰는 화음 · end: 마침 화음 · sub: 한 박을 셋으로 나누는 노래 */
  const WAY = {
    dawn: { p: 'C C Am C', no: { F: .3, G: .5, Dm: .8, Em: .9 } },
    road: { p: 'C C/Am G/C G', no: { F: .3, Dm: .5, Em: .6 } },
    field: { p: 'C C C C', no: { Am: .9, F: .7, G: .7, Dm: 1.4, Em: 1.6 } },
    joy: { p: 'C F C G', no: { Am: .5, Dm: .7, Em: 1.1 } },
    sad: { p: 'Am Dm Am Em', no: { C: 1, G: .9, F: .3 }, end: 'Am' },
    calm: { p: 'F C F C', no: { G: .5, Am: .3, Dm: .5, Em: .7 } },
    semachi: { p: 'C F Am C', no: { G: .6, Dm: .7, Em: .8 }, n: 3 },
    tutti: { p: 'C Am F G', no: { Dm: .3, Em: .5 }, sub: 3 },
  };
  /* 음을 지금 화음에서 가장 가까운 음으로 옮긴다 */
  const fit = (m, c) => { for (const d of [0, -1, 1, -2, 2, -3, 3]) if (CH[c].includes((((m + d) % 12) + 12) % 12)) return m + d; return m; };
  const beats = st => WAY[st].n || 2, all = L => ({ stop(f, w) { for (const q of L) q && q.stop(f, w); } });
  /* 화음의 음들과 가장 가까운 거리(반음 수) */
  const near = (m, c) => { let d = 9; for (const q of CH[c]) { const x = (((m - q) % 12) + 12) % 12; d = Math.min(d, x, 12 - x); } return d; };

  /* 가락 N [{t, d, m, w}] 에 맞는 화음 고르기. 박마다 후보를 견주어 전체가 가장 잘 이어지는 길을 찾는다.
     반음으로 부딪히는 화음(미와 파, 도와 시)은 아예 피한다. */
  function plan(st, N, dur, o = {}) {
    const W = WAY[st], bp = beats(st), bars = Math.max(1, Math.round(dur / 2)), n = bars * bp, d = dur / n, P = W.p.split(' '), way = i => { const b = Math.floor(i / bp); if (b === bars - 1 && bars > 4) return W.end || 'C'; const q = P[b % P.length].split('/'); return q[Math.floor((i % bp) * q.length / bp)]; };
    const own = Array.from({ length: n }, (_, i) => KEYS.map(c => { let s = (c === way(i) ? -.9 : 0) + (W.no[c] || 0); for (const q of N) { const v = (Math.min(q.t + Math.max(q.d, .4), (i + 1) * d) - Math.max(q.t, i * d)) * (q.w ?? 1); if (v <= .02) continue; const x = near(q.m, c); s += x === 1 ? 16 * v + .5 : x ? 1.1 * v : -v; } return s; }));
    const move = (a, b, i) => a === b ? (i % bp ? 0 : .3) : (i % bp ? .9 : 0) + (GO.has(a + '>' + b) ? 0 : .6);
    let cost = own[0].slice(); const back = []; for (let i = 1; i < n; i++) { const next = [], from = []; KEYS.forEach((b, j) => { let best = 1e9, at = 0; KEYS.forEach((a, k) => { const v = cost[k] + move(a, b, i); if (v < best) { best = v; at = k; } }); next.push(best + own[i][j]); from.push(at); }); cost = next; back.push(from); }
    let j = cost.indexOf(Math.min(...cost)); const S = [KEYS[j]]; for (let i = n - 2; i >= 0; i--) { j = back[i][j]; S.unshift(KEYS[j]); }
    /* 성부 이끔: 앞 화음에서 가장 적게 움직이는 자리를 고르고, 가락이 높으면 아래, 낮으면 위에 앉는다. 가락 바로 옆 음(온음)은 되도록 비켜 앉는다 */
    const out = []; out.bp = bp; out.d = d; out.bars = bars; out.boom = o.boom; out.sub = o.sub || W.sub || 4; let V = null, lo = null; for (let i = 0; i < n;) {
      let e = i + 1; while (e < n && S[e] === S[i]) e++; let a = 0, w = 0; const near1 = []; for (const q of N) { const v = Math.min(q.t + q.d, e * d) - Math.max(q.t, i * d); if (v > 0) { a += q.m * v; w += v; near1.push([q.m, v]); } } const m = w ? a / w : 64, mid = m > 65 ? 58 : m < 56 ? 67 : 61, c = S[i]; let bv = null, bc = 1e9;
      for (let q = 51; q <= 68; q++) { if (!CH[c].includes(q % 12)) continue; const v = [q]; for (let z = q + 1; v.length < 3; z++) if (CH[c].includes(z % 12)) v.push(z); const k = (V ? v.reduce((s, z, x) => s + Math.abs(z - V[x]), 0) : 0) + Math.abs(v[1] - mid) * (V ? .5 : 2) + near1.reduce((s, [z, x]) => s + (v.some(y => Math.abs(y - z) === 2) ? 2.6 * x : 0), 0); if (k < bc) { bc = k; bv = v; } } V = bv;
      const r = ROOT[c], t3 = THIRD[c]; lo = lo != null && t3 && i && e < n && t3 !== lo && Math.abs(t3 - lo) + 2.2 < Math.abs(r - lo) ? t3 : r;
      const up = lo === r ? lo + 7 : r + (r < lo ? 12 : 0);                     // 저음이 오갈 짝: 뿌리음이면 다섯째 음, 자리바꿈이면 뿌리음
      for (; i < e; i++) out.push({ n: c, v: V, lo, up, nu: i % bp === 0 || !out.length || out[i - 1].n !== c, len: Math.min(e - i, bp - i % bp), run: e - i });
    } return out;
  }

  /* ── 악단 ── o: {g 묶음, c 지금 화음, b 마디, k 박, t 시각, d 박 길이, x 활기, P 화음표, i 몇째 박} */
  let sd = 0; const J = () => { const r = Math.sin(++sd * 12.9898) * 43758.5453; return r - Math.floor(r) - .5; };                // 사람 손처럼 아주 조금씩 다르게
  const pl = (o, k, m, q, v, p = 0) => Snd.note(o.g, k, m, o.t + q * o.d + J() * .01, .4, v * (1 + J() * .14), p, { cut: o.t + o.c.run * o.d + .04 });      // 화음이 바뀌면 울리던 줄을 막아 앞 화음과 섞이지 않게
  const bow = (g, c, t, D, v, soft = .2) => all([...c.v.map((m, i) => Snd.note(g, 'strings', m, t, D, v * (i === 2 ? 1.05 : .94), (i - 1) * .42, { soft, over: 1 })), Snd.note(g, 'strings', c.lo, t, D, v * .95, .12, { soft: soft * .7, over: 1 })]);
  const pad = (o, v, soft) => { if (o.c.nu) bow(o.g, o.c, o.t, o.c.len * o.d, v, soft); };
  const horns = (o, v) => { if (o.c.nu) [o.c.v[0], o.c.v[2]].forEach((m, i) => Snd.note(o.g, 'horn', m > 66 ? m - 12 : m, o.t, o.c.len * o.d * .96, v, i ? .12 : -.06, { soft: .16, over: 1 })); };
  const PLAY = {
    /* 아침: 잔잔한 현 위에서 하프가 여섯 걸음씩 걷는다 */
    dawn(o) { const { c, k, b, x } = o; pad(o, .34); (k ? [c.v[2], c.v[1], c.v[0]] : [c.lo + 12, c.v[0], c.v[1]]).forEach((m, i) => pl(o, 'harp', m, i / 3, (.34 + .12 * x) * (i || k ? .86 : 1))); if (b % 4 === 2) horns(o, .2 + .12 * x); if (b % 4 === 3 && !k) Snd.perc(o.g, 'tri', o.t, .16, .3); },
    /* 집으로 가는 길: 느린 합주, 드문드문 하프 */
    road(o) { const { c, k, x } = o; pad(o, .31, .24); [k ? c.v[0] : c.lo + 12, k ? c.v[2] : c.v[1]].forEach((m, i) => pl(o, 'harp', m, i / 2, (.26 + .12 * x) * (i ? .85 : 1))); },
    /* 감자밭: 손가락으로 뜯는 현. 되풀이할 때는 살금살금 여려진다 */
    field(o) { const { c, k, b, x, P, i } = o, q = b % 4 > 1 ? .66 : 1; pl(o, 'pizz', k ? c.up : c.lo + 12, 0, (.62 + .12 * x) * q, .1); if (P.boom != null && Math.abs((i + .5) * P.d - P.boom) < .1) return; c.v.forEach((m, z) => pl(o, 'pizz', m, .5, (.44 + .12 * x) * q, (z - 1) * .25)); },
    /* 기쁨: 뜯는 현의 쿵짝, 트라이앵글과 탬버린 */
    joy(o) { const { c, k, b, x } = o; pl(o, 'pizz', k ? c.up : c.lo + 12, 0, .56, .1); c.v.forEach((m, z) => pl(o, 'pizz', m, .5, .38, (z - 1) * .3)); if (!k) Snd.perc(o.g, 'tri', o.t, .2, .3); Snd.perc(o.g, 'tamb', o.t + o.d / 2, .16 + .1 * x, -.3); if (o.c.nu) c.v.slice(1).forEach((m, z) => Snd.note(o.g, 'strings', m, o.t, o.c.len * o.d, .2, z ? .4 : -.4, { soft: .12, over: 1 })); if (b % 2 && k) pl(o, 'glock', c.v[1] + 24, .5, .2); },
    /* 슬픔: 낮은 현, 하나씩 떨어지는 하프 */
    sad(o) { const { c, k, P } = o; pad(o, .36, .3); (k ? [c.v[0], c.v[1]] : [c.v[2], c.v[1]]).forEach((m, i) => pl(o, 'harp', m, i * (P.sub === 3 ? 2 / 3 : .5), i ? .24 : .3)); },
    /* 평온: 물결처럼 오르내리는 하프 */
    calm(o) { const { c, k, b, P } = o, L = P.sub === 3 ? (k ? [c.v[0] + 12, c.v[2], c.v[1]] : [c.v[0], c.v[1], c.v[2]]) : k ? [c.v[1] + 12, c.v[0] + 12, c.v[2], c.v[1]] : [c.v[0], c.v[1], c.v[2], c.v[0] + 12]; pad(o, .34, .42); L.forEach((m, i) => pl(o, 'harp', m, i / L.length, i ? .2 : .26, .1)); if (b % 2 && k) pl(o, 'glock', c.v[0] + 24, 0, .13); },
    /* 아리랑: 세마치 북장단, 비어 있는 다섯째 음정, 가야금처럼 뜯는 하프 */
    semachi(o) { const { c, k, t, d, g, x } = o; if (o.c.nu) [c.lo, c.up, c.v[1]].forEach((m, i) => Snd.note(g, 'strings', m, t, c.len * d, i > 1 ? .24 : .32, (i - 1) * .4, { soft: .24, over: 1 })); pl(o, 'harp', [c.lo + 12, c.up + 12, c.lo + 24][k], 0, k ? .28 : .4); if (k === 1) pl(o, 'harp', c.v[2], 2 / 3, .2); if (!k) { Snd.perc(g, 'gung', t, .46); Snd.perc(g, 'deok', t, .26); } if (k === 1) { Snd.perc(g, 'gung', t, .36); Snd.perc(g, 'deok', t, .2); Snd.perc(g, 'deok', t + d * 2 / 3, .22); } if (k === 2) { Snd.perc(g, 'gung', t, .34); Snd.perc(g, 'deok', t + d / 3, .25); } if (x > .7) horns(o, .22); },
    /* 다 함께: 현과 하프로 시작해 호른, 팀파니, 트라이앵글이 차례로 들어온다 */
    tutti(o) { const { c, k, b, x, g, t, d } = o, tri = o.P.sub === 3; pad(o, .28 + .07 * x); pl(o, 'pizz', k ? c.up : c.lo + 12, 0, .43, .12); (tri ? [c.v[0], c.v[1], c.v[2]] : [c.v[0], c.v[1], c.v[2], c.v[1]]).forEach((m, i, L) => pl(o, 'harp', m, i / L.length, i ? .19 : .24, .1)); if (x > .35) horns(o, .14 + .12 * x); if (x > .45 && !k) Snd.note(g, 'timp', c.lo < 40 ? c.lo + 12 : c.lo, t, .8, .16 + .17 * x); if (x > .5) { Snd.perc(g, 'tri', t + (tri ? d / 3 : d / 2), .13, .3); Snd.perc(g, 'tamb', t + d * (tri ? 2 / 3 : .5), .18, -.3); } if (x > .7) pl(o, 'glock', c.v[(b + k) % 3] + 24, 0, .22); },
  };
  const beat = (st, g, P, i, t, d, x = .5) => { const n = P.length, q = ((i % n) + n) % n; PLAY[st]({ g, P, c: P[q], i: q, b: Math.floor(q / P.bp), k: q % P.bp, t, d, x }); };
  /* 반주 전체를 사건 줄로: t0 초부터, sp 빠르기로 */
  const events = (st, P, bus, x, t0 = 0, sp = 1) => P.map((_, i) => ({ t: (t0 + i * P.d) / sp, acc: 1, fn: t => beat(st, bus, P, i, t, P.d / sp, typeof x === 'function' ? x() : x) }));

  /* 마침 화음 */
  function close(g, st, t, v = 1) {
    const sad = (WAY[st] || {}).end === 'Am', L = sad ? [45, 57, 60, 64, 69] : [36, 55, 60, 64, 72], q = L.map((m, i) => Snd.note(g, 'strings', m, t, sad ? 1.5 : 1.2, .36 * v, [.12, -.4, 0, .3, -.2][i], { soft: sad ? .2 : .1, over: 1, rel: 2.4 }));
    [L[1], L[2], L[3], L[4], L[2] + 12, L[3] + 12, L[4] + 12].slice(0, sad ? 4 : 7).forEach((m, i) => q.push(Snd.note(g, 'harp', m, t + i * (sad ? .11 : .055), .6, (.34 - i * .02) * v))); if (!sad) q.push(Snd.note(g, 'glock', 84, t + .4, .5, .24 * v)); if (/field|tutti/.test(st)) q.push(Snd.note(g, 'timp', 48, t, .8, .36 * v)); return all(q);
  }
  /* 깜짝 총주: 사 장조 화음을 모두 함께 */
  const boom = (g, t, v = 1) => all([Snd.note(g, 'timp', 43, t, 1, v), Snd.perc(g, 'bd', t, v * .8), Snd.perc(g, 'cyf', t, v * .8), ...[43, 50, 55, 59, 62, 67, 71].map((m, i) => Snd.note(g, 'strings', m, t, .42, v * .62, (i % 3 - 1) * .4, { soft: .012, over: 1 })), ...[55, 59, 62].map((m, i) => Snd.note(g, 'horn', m, t, .42, v * .62, (i - 1) * .2, { over: 1 })), Snd.note(g, 'glock', 79, t, .5, v * .4)]);
  /* 하프로 화음 한 번 훑기 */
  const strum = (g, c, t, v = .4) => [c.v[0], c.v[1], c.v[2], c.v[0] + 12, c.v[1] + 12].forEach((m, i) => Snd.note(g, 'harp', m, t + i * .05, .8, v, 0, { cut: c.cut }));
  /* 넷째–다섯째–첫째 화음으로 맺는 인사 */
  function cadence(g, t) {
    const F = { n: 'F', v: [60, 65, 69], lo: 41 }, Gx = { n: 'G', v: [59, 62, 67], lo: 43 }, C = { n: 'C', v: [60, 64, 67], lo: 36 }; [[F, 0, .8], [Gx, .8, .8], [C, 1.6, 2.4]].forEach(([c, q, d], i) => {
      const s = t + q; bow(g, c, s, d, .52, .03); c.v.forEach((m, j) => { Snd.note(g, 'horn', m > 66 ? m - 12 : m, s, d * .95, .4, (j - 1) * .15, { over: 1 }); Snd.note(g, 'harp', m, s + j * .05, .8, .42); Snd.note(g, 'harp', m + 12, s + .15 + j * .05, .8, .36); }); Snd.note(g, 'flute', c.v[2] + 12, s, d * .95, .5); Snd.note(g, 'violin', c.v[1] + 12, s, d * .95, .46); Snd.note(g, 'timp', c.lo < 40 ? 48 : c.lo, s, 1, .4 + .15 * i);
      if (i === 1) for (let z = 0; z < 7; z++) Snd.note(g, 'timp', 43, s + .24 + z * .078, .1, .16 + z * .04); if (i === 2) { Snd.perc(g, 'cyf', s, .62); Snd.perc(g, 'bd', s, .5); [84, 88, 91].forEach((m, z) => Snd.note(g, 'glock', m, s + z * .09, .6, .4)); }
    });
  }
  return { CH, WAY, fit, plan, beats, beat, events, bow, close, boom, strum, cadence, all, near };
})();

/* ── 진행 시계: 조금씩 미리 예약하며 연주한다 ── */
class Seq {
  /* ev: [{t, fn(when, lap)}] 정렬됨 · dur 한 바퀴 · loop · acc: [{st, plan, bus, x, on}] 반주 · fin: {st, v} 끝나면 울릴 마침 화음 · kill: 멈출 때 함께 끌 묶음 */
  constructor(o) { this.o = o; Snd.init(); this.g = Snd.bus(Snd.G, 1); this.i = 0; this.lap = 0; this.bt = 0; this.on = true; this.far = .32; this.t0 = Snd.now() + Math.max(.2, o.lead ?? .2); this.tick(); this.tm = setInterval(() => this.tick(), 45); }
  tick() {
    if (!this.on) return; const w = performance.now(), gap = this.lt ? (w - this.lt) / 1000 : 0; this.lt = w; this.far = clamp(Math.max(this.far * .985, gap * 1.6 + .1), .32, 1.4);      // 화면이 버벅여 시계가 늦게 돌면 더 멀리까지 미리 예약한다: 음이 빠지지 않게
    const o = this.o, A = Snd.now() + this.far, N = Snd.now() - .06, ev = o.ev || [];
    for (; ;) { const e = ev[this.i]; if (e) { const t = this.t0 + this.lap * o.dur + e.t; if (t > A) break; if (t > N) e.fn(t, this.lap, this.g); this.i++; } else if (o.loop && ev.length && this.t0 + (this.lap + 1) * o.dur < A + 1) { this.lap++; this.i = 0; } else break; }
    if (o.acc) { const P = this.plan(o.acc[0]), d = P.d, n = Math.round(o.dur / d); for (; ;) { const t = this.t0 + this.bt * d; if (t > A || (!o.loop && this.bt >= n)) break; if (t > N) for (const a of o.acc) if (!a.on || a.on()) Band.beat(a.st, a.bus || this.g, this.plan(a), this.bt % n, t, d, typeof a.x === 'function' ? a.x() : a.x ?? .5); this.bt++; } }
    if (o.fin && !this.end && this.t0 + o.dur < A) this.end = Band.close(Snd.G, o.fin.st, this.t0 + o.dur, o.fin.v ?? 1);
    if (!o.loop && this.pos > o.dur + (o.tail ?? .5)) { const f = o.onend; this.end = null; this.stop(); f && f(); }
  }
  plan(a) { return typeof a.plan === 'function' ? a.plan() : a.plan; }
  /* 연주 도중에 갈아입힌 반주: 다음 마디를 기다리지 않고 지금 화음부터 깔아 준다. 훑어 줄 화음을 돌려준다(곧 바뀔 참이면 다음 화음) */
  join(a, v = .36) {
    const P = this.plan(a), n = P.length, d = P.d, now = Snd.now() + .02, i = Math.max(0, Math.floor((now - this.t0) / d)), g = a.bus || this.g, put = k => { const c = P[k % n], t = this.t0 + k * d, s = Math.max(now, t), left = t + c.len * d - s; if (left > .35) Band.bow(g, c, s, left, v, .12); };
    if (this.bt > i) { put(i); for (let q = i + 1; q < this.bt; q++) if (P[q % n].nu) put(q); }                    // 이미 예약이 끝난 박은 새 반주가 직접 채운다
    let k = i, c = P[k % n]; if (this.t0 + (k + c.run) * d - now < .35) { k += c.run; c = P[k % n]; } return { ...c, cut: this.t0 + (k + c.run) * d + .04 };
  }
  get pos() { return Snd.heard() - this.t0; }
  get u() { const p = this.pos / this.o.dur; return this.o.loop ? p - Math.floor(p) : p; }
  stop() { if (!this.on) return; this.on = false; clearInterval(this.tm); if (this.end) this.end.stop(.06); this.g.kill(); if (this.o.kill) this.o.kill.forEach(b => b.kill()); }
}
