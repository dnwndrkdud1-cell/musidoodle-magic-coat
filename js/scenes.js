/* 다섯 장면의 배경과 변신. 아이가 그린 선이 산, 다리, 감자, 날씨, 실이 된다. */
const INK = '#4d217d';
const layer = (W, H, fn) => { const d = App.dpr, k = document.createElement('canvas'); k.width = Math.max(1, Math.round(W * d)); k.height = Math.max(1, Math.round(H * d)); const c = k.getContext('2d'); c.scale(d, d); fn(c); return k; };
/* 다 쓴 큰 그림판은 바로 비운다. 태블릿 사파리는 그림판에 쓸 수 있는 메모리가 정해져 있어, 저절로 치워지기를 기다리면 화면이 비어 버릴 수 있다 */
const drop = o => { if (o) for (const v of Object.values(o)) for (const k of v instanceof HTMLCanvasElement ? [v] : v && (Array.isArray(v) || Object.getPrototypeOf(v) === Object.prototype) ? Object.values(v) : []) if (k instanceof HTMLCanvasElement && !k.isConnected) k.width = k.height = 1; };
const put = (c, k, W, H, a = 1, x = 0, y = 0) => { if (a <= .003) return; const o = c.globalAlpha; c.globalAlpha = o * Math.min(1, a); c.drawImage(k, x, y, W, H); c.globalAlpha = o; };
function sky(c, W, H, cols, h0 = 0) { const g = c.createLinearGradient(0, h0, 0, H); cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k)); c.fillStyle = g; c.fillRect(0, 0, W, H); }
const ridge = (W, y, amp, n, seed, tilt = 0) => { const r = rng(seed), a = r() * 9, b = r() * 9, P = []; for (let i = 0; i <= n; i++) { const t = i / n; P.push([-20 + t * (W + 40), y + Math.sin(t * 5.2 + a) * amp + Math.sin(t * 11 + b) * amp * .34 + (t - .5) * tilt]); } return P; };
const at = (P, x) => { for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const a = P[i - 1], b = P[i]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0] || 1)); } return P[P.length - 1][1]; };
/* 앱과 같은 획: 흰 테두리 + 친구 색 */
function ink(c, P, col, w, o = {}) {
  if (!P.length) return; c.lineCap = 'round'; c.lineJoin = 'round'; const path = () => { c.beginPath(); c.moveTo(P[0][0], P[0][1]); if (P.length === 1) c.lineTo(P[0][0] + .1, P[0][1]); for (let i = 1; i < P.length - 1; i++) c.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); if (P.length > 1) c.lineTo(P[P.length - 1][0], P[P.length - 1][1]); };
  if (o.shadow !== 0) { c.save(); c.translate(0, w * .28); path(); c.strokeStyle = 'rgba(40,14,80,.16)'; c.lineWidth = w * 1.55; c.stroke(); c.restore(); }
  path(); c.strokeStyle = o.case || '#fff'; c.lineWidth = w * 1.6; c.stroke(); if (o.dash) c.setLineDash(o.dash); path(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); c.setLineDash([]);
}

const Scenes = {
  /* 1. 새벽 산: 선 아래가 산이 되고 해가 떠오른다 */
  tomato: {
    init(S) {
      const { W, H, V } = S, b = V.y1, u = V.rh, k = S.k; this.far = ridge(W, b - u * .8, u * .5, 26, 5, -u * .4); this.near = ridge(W, b + u * .55, u * .18, 22, 8);
      const hills = (c, a, l, a2) => { Art.hill(c, this.far.map(p => [p[0], p[1] - u * .9]), H, a2, { grain: .5 }); Art.hill(c, this.far, H, a, { line: l, w: 4 * k, grain: .5 }); };
      this.farN = layer(W, H, c => hills(c, '#8f7fd0', '#6a56b4', '#a997dc')); this.farD = layer(W, H, c => hills(c, '#a5dba0', '#58b878', '#c6e9b4'));
      const near = (c, a, l, g) => { Art.hill(c, this.near, H, a, { line: l, w: 5 * k, grain: .5, dy: 6 * k }); const r = rng(3); for (let i = 0; i < W / 46; i++) { const x = r() * W; Art.grass(c, x, at(this.near, x) + r() * (H - b) * .5 + 8 * k, .9 * k, g, i + 2); } };
      this.nearN = layer(W, H, c => near(c, '#4f4596', '#372c78', '#6a5fb4')); this.nearD = layer(W, H, c => near(c, '#54bb74', '#22804d', '#22804d'));
      const r = rng(12); this.stars = Array.from({ length: 26 }, () => [r() * W, r() * b * .62, 1.5 + r() * 3.5, r() * 9]); this.fl = Array.from({ length: Math.round(W / 62) }, (_, i) => { const x = (i + .3 + r() * .5) * 62; return [x, at(this.near, x) + 10 * k + r() * (H - b) * .42, (.8 + r() * .4) * k, ['#ff6b4a', '#ffd23f', '#ffffff', '#ff9fc0', '#8a5bd0'][Math.floor(r() * 5)], r() * .5, i + 1]; }).sort((a, b) => a[1] - b[1]);
      this.sunx = S.port ? .74 : .79;
    },
    back(c, S) {
      const { W, H, V, t, p } = S, e = ease.io(p), k = S.k; sky(c, W, V.y1 + V.rh * 2, [mix3('#4a3a90', '#8f86e0', '#64c3f3', e), mix3('#a884cf', '#ffb9a6', '#bfe9f4', e), mix3('#f0b3b8', '#ffe2a2', '#fff0b4', e)]);
      if (p < .7) for (const s of this.stars) { c.globalAlpha = (1 - p / .7) * (.45 + .55 * Math.sin(t * 1.3 + s[3]) ** 2); c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(s[0], s[1], s[2] * .55 * k, 0, TAU); c.fill(); } c.globalAlpha = 1;
      const R = clamp(Math.min(W, H) * .13, 44, 104), sx = W * this.sunx, y0 = at(this.far, sx) - V.rh * .9 + R * .12, y1 = Math.max(R * 1.45, V.y0 + R * .5), sy = lerp(y0, y1, ease.io(clamp(p * 1.05)));
      if (p > .08) Art.glow(c, sx, sy, R * 5, '#ffec96', .6 * p);
      Art.sun(c, sx, sy + Math.sin(t * .8) * 2, R, { awake: p > .5 ? clamp((p - .5) * 4 + .5) : 0, t });
      put(c, this.farN, W, H); put(c, this.farD, W, H, e);
      const d = (t * 9) % (W + 300); Art.cloud(c, W + 150 - d, V.y0 + V.rh * .4, .62 * k, { col: mix('#d9cdf2', '#ffffff', e), line: mix('#8f7fd0', '#a5cfe8', e) }); Art.cloud(c, ((W * .25 - t * 6) % (W + 300) + W + 300) % (W + 300) - 150, V.y0 + V.rh * 1.7, .44 * k, { col: mix('#d9cdf2', '#ffffff', e), line: mix('#8f7fd0', '#a5cfe8', e) });
    },
    under(c, S) {                                                  // 선 아래를 산으로
      const { V, p } = S, e = ease.io(p), H = S.H; for (const st of S.all) {
        const [a, b] = Score.span(st); if (b - a < .03) continue; const Q = Score.sample(st, 160), P = []; for (let i = 0; i < 160; i++) if (Q[i] != null) P.push([V.x((i + .5) / 160), V.y(Q[i])]); if (P.length < 3) continue; const g = S.grow(st), F = P.filter((_, i) => i % 3 === 0 || i === P.length - 1).map(q => [q[0] - 4, lerp(V.y1 + V.rh, q[1] + 9, g)]);
        const A = F[0], B = F[F.length - 1], u = V.rh, side = (P, d) => [[A[0] - u * 3.4, H], [A[0] - u * 1.5, A[1] + u * 1.5 + d], [A[0] - u * .55, A[1] + u * .3 + d], ...P, [B[0] + u * .5, B[1] + u * .3 + d], [B[0] + u * 1.6, B[1] + u * 1.4 + d], [B[0] + u * 3.4, H]];
        Art.paper(c, side(F, 0), mix3('#6b5bb8', '#7f8fc4', '#7ccd86', e), { grain: .5 }); c.globalAlpha = .5; Art.paper(c, side(F.map(q => [q[0], q[1] + u * 1.1]), u * 1.1), mix3('#5a4aa8', '#6f7fb8', '#5fbd77', e), { grain: 0 }); c.globalAlpha = 1;
      }
    },
    front(c, S) { const { W, H, p } = S; put(c, this.nearN, W, H); put(c, this.nearD, W, H, ease.io(p)); for (const f of this.fl) { const g = clamp((p - f[4]) * 2.6); if (g > 0) Art.flower(c, f[0], f[1], f[2], f[3], ease.back(g), f[5]); } },
    target(c, S, q, x, y, r) { const pu = 1 + Math.sin(S.t * 3 + q.u * 9) * .07; if (q.lit) { c.globalAlpha = .9; Art.star(c, x, y - r * .1, r * .8, '#fff3b0', S.t * .3, 3); c.globalAlpha = 1; return; } c.save(); c.translate(x, y); c.scale(pu, pu); const P = [[0, -r * 1.35], [r * .55, -r * .45], [r * .78, r * .2], [r * .5, r * .75], [0, r * .92], [-r * .5, r * .75], [-r * .78, r * .2], [-r * .55, -r * .45]]; Art.sticker(c, P, P.map(p => [p[0] * .92 - 2, p[1] * .92 + 3]), '#8fd8ff', '#2d7fd6', Math.max(2.4, r * .16), { seed: 3 }); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-r * .24, r * .1, r * .13, r * .24, .3, 0, TAU); c.fill(); c.restore(); },
  },

  /* 2. 노을 다리: 긴 선은 다리, 짧은 점은 기둥이 된다 */
  carrot: {
    init(S) {
      const { W, H, V } = S, k = S.k, b = V.y1; this.far = ridge(W, V.y(V.lo + 1.4), V.rh * .5, 24, 15, 0); const r = rng(9);
      const mk = (a, a2, l, w1, w2) => c => { Art.hill(c, this.far.map(p => [p[0], p[1] - V.rh * .8]), H, a2, { grain: .5 }); Art.hill(c, this.far, H, a, { line: l, w: 4 * k, grain: .5 }); const y = b + V.rh * .1; Art.paper(c, [[-20, H + 20], [-20, y], [W * .3, y + 6], [W * .7, y - 4], [W + 20, y + 5], [W + 20, H + 20]], w1, { grain: .5 }); const q = rng(4); for (let i = 0; i < W / 58; i++) { const x = q() * W, yy = y + 16 * k + q() * (H - y - 22 * k), n = (26 + q() * 40) * k; Art.marker(c, [[x, yy], [x + n * .25, yy - 4 * k], [x + n * .5, yy], [x + n * .75, yy - 4 * k], [x + n, yy]], 3.2 * k, w2, { seed: i + 1 }); } };
      this.A = layer(W, H, mk('#d9738b', '#f09a8b', '#b44d74', '#7f6bd0', '#a896ea')); this.B = layer(W, H, mk('#5b4796', '#7a5cae', '#43307c', '#3f3186', '#6a5cc0')); this.st = Array.from({ length: 22 }, () => [r() * W, r() * V.y1 * .5, 1.5 + r() * 3, r() * 9]);
      this.hs = clamp(V.rh / 80, .42, .92 * App.u); this.hx = Math.min(V.x(.965), W - 90 * this.hs - 4);
    },
    back(c, S) {
      const { W, H, V, t, p } = S, k = S.k, e = ease.io(clamp(p * 1.1 - .1)); sky(c, W, V.y1, [mix('#ff9d74', '#33276f', e), mix('#ffc27a', '#8a5cab', e), mix('#ffe9a6', '#ff9f86', e)]);
      const R = clamp(Math.min(W, H) * .15, 50, 120), sy = lerp(at(this.far, W * .2) - V.rh * 1.6, at(this.far, W * .2) + R * .5, e); Art.paper(c, Art.oval(W * .2, sy, R * 1.35, R * 1.35, 14, 4, .03), 'rgba(255,240,170,.35)', { grain: 0 }); Art.sun(c, W * .2, sy, R, { awake: .2, t, col: '#ffd34d', ray: '#ff8a3d' });
      if (e > .3) for (const s of this.st) { c.globalAlpha = (e - .3) * (.4 + .6 * Math.sin(t * 1.2 + s[3]) ** 2); c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(s[0], s[1], s[2] * .55 * k, 0, TAU); c.fill(); } c.globalAlpha = 1; put(c, this.A, W, H); put(c, this.B, W, H, e);
    },
    pillar(c, S, x, y, w, top, e) { const H = S.H, k = S.k; Art.paper(c, [[x - w * .38, y + 6 * k], [x + w * .36, y + 5 * k], [x + w * .46, H], [x - w * .48, H]], mix(['#c9708a', '#b9628a', '#a95b92'][Math.round(x / 37) % 3], '#4a3a86', e), { grain: .5 }); Art.marker(c, [[x + w * .4, y + 8 * k], [x + w * .47, (y + S.V.y1) / 2], [x + w * .46, S.V.y1 + 20 * k]], 3 * k, mix('#8f4470', '#33276f', e), { seed: 3 }); },
    under(c, S) {
      const { V, p } = S, e = ease.io(clamp(p * 1.1 - .1)), k = S.k, cw = V.x(1 / 32) - V.x(0);
      for (const n of S.notesAll()) { const x0 = V.x(n.c / 32), x1 = V.x((n.c + n.n) / 32), y = V.y(n.r), long = n.n >= 4, g = S.strokes[n.s - S.given.length] ? S.grow(S.strokes[n.s - S.given.length]) : 1;
        if (long) { const m = Math.max(2, Math.round((x1 - x0) / (cw * 3.2))); for (let i = 0; i <= m; i++) this.pillar(c, S, lerp(x0 + cw * .4, x1 - cw * .4, i / m), y + 12 * k, cw * .62, 0, e); } else this.pillar(c, S, (x0 + x1) / 2, y, Math.max(cw * 1.3, x1 - x0 - cw * .3), 0, e); }
      this.home(c, S);
    },
    home(c, S) { const { V, p } = S, k = S.k, y = V.y(6), lit = clamp((p - .55) * 2.6); const w = 92 * this.hs; Art.paper(c, [[this.hx - w, y + 4 * k], [this.hx + w * .9, y + 2 * k], [this.hx + w * 1.4, S.H], [this.hx - w * .8, S.H]], mix('#8fbf6a', '#3f6f63', ease.io(p)), { grain: .5 }); Art.house(c, this.hx, y + 5 * k, this.hs, { lit }); },
    over(c, S) {                                                    // 다리 널판과 등불
      const { V, p, u, playing } = S, k = S.k, cw = V.x(1 / 32) - V.x(0), e = ease.io(clamp(p * 1.1 - .1));
      for (const n of S.notesAll()) { const x0 = V.x(n.c / 32), x1 = V.x((n.c + n.n) / 32), y = V.y(n.r), mine = n.s >= S.given.length, long = n.n >= 4;
        if (!long) { const xm = (x0 + x1) / 2, w = Math.max(cw * 1.5, x1 - x0) * .56, P = [[xm - w, y], [xm - w * .9, y - 5 * k], [xm + w * .92, y - 6 * k], [xm + w, y + 1 * k], [xm + w * .8, y + 10 * k], [xm - w * .82, y + 11 * k]]; Art.paper(c, P, mix('#ffdca6', '#b79be0', e), { shadow: [0, 5 * k, 'rgba(60,20,80,.2)'] }); Art.marker(c, [[xm - w, y - 2 * k], [xm, y - 7 * k], [xm + w, y - 3 * k]], 3.4 * k, mix('#d9823a', '#6d4fb0', e), { seed: n.c + 1 }); }
        else { const g = mine && S.strokes[n.s - S.given.length] ? S.grow(S.strokes[n.s - S.given.length]) : 1, xe = lerp(x0, x1, g), P = [[x0 + 2, y - 3 * k], [xe - 2, y - 4 * k], [xe - 1, y + 13 * k], [x0 + 3, y + 14 * k]]; Art.paper(c, P, mix('#ffb65a', '#e08a5a', e), { shadow: [0, 6 * k, 'rgba(60,20,80,.22)'] }); c.strokeStyle = 'rgba(150,70,20,.4)'; c.lineWidth = 2 * k; for (let x = x0 + cw * .8; x < xe - 4; x += cw * .8) { c.beginPath(); c.moveTo(x, y - 2 * k); c.lineTo(x + 1.5, y + 12 * k); c.stroke(); }
          const m = Math.max(1, Math.round((x1 - x0) / (cw * 2))); for (let i = 0; i <= m; i++) { const X = lerp(x0 + 5 * k, x1 - 5 * k, i / m); if (X > xe) continue; const h2 = V.rh * .62, uu = lerp(n.c, n.c + n.n, i / m) / 32, on = S.lamps && S.lamps[Math.min(31, Math.floor(uu * 32))] ? 1 : 0; Art.marker(c, [[X, y - 3 * k], [X + 1, y - h2]], 3 * k, '#7a3d5a', { seed: i + 2 }); if (on) Art.glow(c, X, y - h2 - 4 * k, 36 * k, '#ffe678', .8); Art.paper(c, Art.oval(X + 1, y - h2 - 4 * k, 8 * k, 9 * k, 8, i + 3), on ? '#fff0a0' : mix('#ffd9a0', '#8f7fd0', e), { grain: .5 }); } } }
    },
    front() { },
    target(c, S, q, x, y, r) {
      const V = S.V, k = S.k, x0 = V.x(q.c / 32), x1 = V.x((q.c + q.n) / 32); if (q.lit) return; const a = .55 + .45 * Math.sin(S.t * 3.2); c.save(); c.lineCap = 'round'; c.setLineDash([V.rh * .16, V.rh * .3]); c.lineWidth = Math.max(8, V.rh * .24); c.strokeStyle = `rgba(255,255,255,${.5 + .4 * a})`; c.beginPath(); c.moveTo(x0 + 6, y + 3 * k); c.lineTo(x1 - 6, y + 3 * k); c.stroke(); c.restore();
      if (q.n >= 4) for (const X of [x0 + 4 * k, x1 - 4 * k]) { Art.paper(c, Art.oval(X, y + 3 * k, 9 * k * (1 + .12 * a), 9 * k * (1 + .12 * a), 9, 4), '#fff', { grain: .4 }); Art.marker(c, Art.oval(X, y + 3 * k, 9 * k, 9 * k, 9, 4), 3 * k, '#eb6c02', { closed: true, seed: 2 }); }
    },
  },

  /* 3. 감자밭: 점 하나가 감자 한 알 */
  potato: {
    init(S) {
      const { W, H, V } = S, k = S.k; this.top = V.y0 - V.rh * .35; this.far = ridge(W, this.top - V.rh * .1, V.rh * .22, 20, 31); const r = rng(17);
      this.L = layer(W, H, c => {
        Art.hill(c, ridge(W, this.top - V.rh * .7, V.rh * .4, 20, 3), H, '#bfe5a6', { grain: .5 }); Art.hill(c, this.far, H, '#7ccb7a', { line: '#2f9a58', w: 4 * k, grain: .5 }); for (let i = 0; i < Math.max(2, W / 330); i++) Art.tree(c, W * (.12 + i * .36 + r() * .1), at(this.far, W * (.12 + i * .36)) + 6, (.42 + r() * .16) * k, '#4bb56d', '#1f8a50', i + 1);
        const y = V.y0 - V.rh * .12; Art.paper(c, [[-20, H + 20], [-20, y + 6], [W * .25, y - 4], [W * .6, y + 5], [W + 20, y - 3], [W + 20, H + 20]], '#c08348', { grain: .8, shadow: [0, -5 * k, 'rgba(60,30,10,.12)'] });
        for (let i = V.lo; i <= V.hi; i++) { const yy = V.y(i), s = i * 7 + 3, P = []; for (let q = 0; q <= 14; q++) P.push([-10 + q / 14 * (W + 20), yy + V.rh * .2 + (rng(s + q)() - .5) * V.rh * .07]); Art.paper(c, [...P, ...P.slice().reverse().map(p => [p[0], p[1] + V.rh * .28])], i % 2 ? '#a96d38' : '#b0743c', { grain: .6 }); Art.marker(c, P, 3 * k, '#8a5226', { seed: i + 1, step: 16 }); for (let q = 0; q < W / 150; q++) Art.paper(c, Art.oval(r() * W, yy + V.rh * (.55 + r() * .2), 4 * k, 3 * k, 6, q + 1), '#8a5226', { grain: 0 }); }
        const yb = V.y1 + V.rh * .12, F = ridge(W, yb, 5 * k, 16, 6); Art.hill(c, F, H, '#5cb86c', { line: '#23854c', w: 5 * k, grain: .5 }); for (let i = 0; i < W / 52; i++) { const x = r() * W; Art.grass(c, x, yb + 14 * k + r() * (H - yb) * .6, .9 * k, '#23854c', i + 3); }
      }); this.birds = Array.from({ length: S.port ? 4 : 6 }, (_, i) => ({ x: V.x(.53 + i * (S.port ? .125 : .085)), y: V.y([8, 5, 7, 9, 6, 8][i]) + V.rh * .22, s: clamp(V.rh / 74, .5, .95 * App.u), f: i % 2, ph: i * 1.7, hop: 0, gone: 0 }));
    },
    back(c, S) { const { W, H, V, t } = S, k = S.k; sky(c, W, V.y0 + 20, ['#7fd0f7', '#e2f6e4']); Art.sun(c, W * .87, V.y0 * .45 + 6, clamp(V.y0 * .34, 26, 46 * App.u), { awake: 1, t }); Art.cloud(c, ((W * .3 + t * 7) % (W + 260)) - 130, V.y0 * .5, .5 * k); Art.cloud(c, ((W * .85 + t * 5) % (W + 260)) - 130, V.y0 * .3, .36 * k); put(c, this.L, W, H); },
    under() { },
    over(c, S) {
      const { V, t, dt } = S, k = S.k, s = clamp(V.rh / 66, .5, 1.05 * App.u);
      const it = S.all.map(st => ({ st, u: st.p[0][0], v: st.p[0][1] })).sort((a, b) => b.v - a.v);
      for (const q of it) { const x = V.x(q.u), y = V.y(q.v) + V.rh * .3, st = q.st, a = S.grow(st), j = st.pop || 0, hop = j > 0 ? Math.sin(Math.min(1, j) * Math.PI) : 0, big = st.boom ? 1.75 : 1; c.beginPath(); c.ellipse(x, y + 2 * k, 24 * s * big, 8 * s * big, 0, 0, TAU); c.fillStyle = 'rgba(80,40,14,.55)'; c.fill();
        const out = st.out || 0; if (out > 0) Art.mini(c, x, y - hop * V.rh * .75, s * big * (.6 + .4 * out), { mouth: hop > .1 ? 1 : 0, sq: hop > .1 ? -.12 * hop : Math.sin(t * 3 + q.u * 20) * .02, rot: Math.sin(q.u * 40) * .08, col: st.boom ? '#ffcf6b' : undefined }); else { Art.marker(c, [[x, y], [x + 1, y - 10 * s * a], [x, y - 19 * s * a]], 4 * s, '#1f9d55', { seed: 2 }); Art.paper(c, Art.move([[0, 0], [14, -13], [21, -3], [9, 4]], x, y - 18 * s * a, s * a * big), '#5cc16f', { grain: .5 }); Art.paper(c, Art.move([[0, 0], [-13, -12], [-20, -3], [-8, 4]], x, y - 18 * s * a, s * a * big), '#6fd07f', { grain: .5 }); }
        if (st.boom && out <= 0) Art.star(c, x, y - 44 * s, 11 * s * (1 + .15 * Math.sin(t * 6)), '#fff3b0', t, 2); Art.paper(c, [[x - 25 * s * big, y + 1], [x - 12 * s, y - 5 * s], [x + 10 * s, y - 4 * s], [x + 25 * s * big, y + 2], [x + 14 * s, y + 11 * s], [x - 15 * s, y + 11 * s]], '#a96d38', { grain: .5 }); }
      for (const b of this.birds) { if (b.gone > 2.4) continue; if (S.flee) { b.gone += dt; const g = b.gone; Art.bird(c, b.x + (b.f ? -1 : 1) * 60 * g * k + 130 * g * g * k, b.y - 330 * g * g * k - 50 * g * k, b.s, { fly: t * 26 + b.ph, flip: false, rot: -.25 }); } else { b.hop = Math.max(0, b.hop - dt * 3.4); const pk = Math.max(0, Math.sin(t * 5 + b.ph) * Math.sin(t * .9 + b.ph * 2)); Art.bird(c, b.x, b.y - Math.sin(b.hop * Math.PI) * 16 * k, b.s, { flip: b.f, peck: b.hop > 0 ? 0 : pk }); } }
    },
    front() { },
    target(c, S, q, x, y, r) { if (q.lit) return; const k = S.k, a = .5 + .5 * Math.sin(S.t * 3.4 - q.c * .5), Y = y + S.V.rh * .3, R = Math.min(S.V.rh * .3, (S.V.x(1 / 16) - S.V.x(0)) * .42) * (q.boom ? 1.35 : 1); c.beginPath(); c.ellipse(x, Y, R, R * .42, 0, 0, TAU); c.fillStyle = 'rgba(70,34,10,.75)'; c.fill(); c.lineWidth = 3.5 * k; c.setLineDash([7 * k, 6 * k]); c.strokeStyle = `rgba(255,246,200,${.55 + .45 * a})`; c.beginPath(); c.ellipse(x, Y, R * (1.12 + .1 * a), R * (.55 + .06 * a), 0, 0, TAU); c.stroke(); c.setLineDash([]); if (q.boom) Art.star(c, x, Y - R * .9 - 6 * a, R * .42, '#ffe27a', S.t, 3); },
  },

  /* 4. 마음 날씨: 같은 선이 무지개, 빗물, 물결이 된다 */
  garlic: {
    init(S) {
      const { W, H, V } = S, k = S.k, b = V.y1; this.near = ridge(W, b + V.rh * .2, V.rh * .22, 22, 41); this.far = ridge(W, b - V.rh * .7, V.rh * .4, 22, 23);
      const mk = (a, l, a2, g) => c => { Art.hill(c, this.far, H, a2, { grain: .5 }); Art.hill(c, this.near, H, a, { line: l, w: 5 * k, grain: .5 }); const r = rng(6); for (let i = 0; i < W / 60; i++) { const x = r() * W; Art.grass(c, x, at(this.near, x) + 12 * k + r() * (H - b) * .5, .9 * k, g, i + 3); } };
      this.G = { none: layer(W, H, mk('#a79fc2', '#8178a6', '#bdb6d2', '#8178a6')), joy: layer(W, H, mk('#7dcf72', '#2f9a58', '#b9e58f', '#2f9a58')), sad: layer(W, H, mk('#5a78b8', '#3b5592', '#7f9bcf', '#3b5592')), calm: layer(W, H, mk('#3f9486', '#22685f', '#6bb8a3', '#22685f')) }; this.w = { none: 1, joy: 0, sad: 0, calm: 0 };
      const r = rng(77); this.rain = Array.from({ length: Math.round(W / 13) }, () => [r() * W, r(), .7 + r() * .7]); this.fire = Array.from({ length: 16 }, () => [r() * W, V.y0 + r() * (b - V.y0), r() * 9]); this.fl = Array.from({ length: Math.round(W / 70) }, (_, i) => { const x = (i + .2 + r() * .6) * 70; return [x, at(this.near, x) + 10 * k + r() * (H - b) * .4, (.8 + r() * .4) * k, ['#ff6b4a', '#ff9fc0', '#ffffff', '#8a5bd0', '#ffd23f'][i % 5], i + 3]; });
    },
    back(c, S) {
      const { W, H, V, t, dt } = S, k = S.k, w = this.w, m = S.moodId || 'none'; for (const q in w) w[q] = lerp(w[q], q === m ? 1 : 0, 1 - Math.exp(-dt * 4)); const B = { none: ['#aaa2c6', '#d8d2e6'], joy: ['#ffc12e', '#fff2ae'], sad: ['#3a5796', '#a4bbe0'], calm: ['#1d5a6b', '#b6e4cf'] }; sky(c, W, V.y1, B.none); for (const q of ['joy', 'sad', 'calm']) if (w[q] > .01) { c.globalAlpha = w[q]; sky(c, W, V.y1, B[q]); c.globalAlpha = 1; }
      const R = clamp(Math.min(W, H) * .1, 34, 82 * App.u); if (w.joy > .02) { c.globalAlpha = w.joy; Art.sun(c, W * .84, V.y0 + R * .55, R * (.6 + .4 * w.joy), { awake: 1, t, col: '#ff9d3c', line: '#e8502a', ray: '#ff7a2e' }); c.globalAlpha = 1; } if (w.calm > .02) { c.globalAlpha = w.calm; Art.moon(c, W * .84, V.y0 + R * .5, R * .85); c.globalAlpha = 1; }
      const cl = w.none * .9 + w.sad; if (cl > .02) { c.globalAlpha = cl; const col = mix('#ece8f6', '#7e9ad0', w.sad), ln = mix('#9b91bd', '#3b5592', w.sad); Art.cloud(c, W * .2 + Math.sin(t * .2) * 20, V.y0 + V.rh * .6, .95 * k, { col, line: ln }); Art.cloud(c, W * .78 + Math.sin(t * .23 + 2) * 20, V.y0 + V.rh * .3, 1.1 * k, { col, line: ln }); Art.cloud(c, W * .5 + Math.sin(t * .18 + 4) * 24, V.y0 - V.rh * .1, .7 * k, { col, line: ln }); c.globalAlpha = 1; }
      put(c, this.G.none, W, H); for (const q of ['joy', 'sad', 'calm']) put(c, this.G[q], W, H, w[q]);
      if (w.sad > .02) { c.strokeStyle = `rgba(214,232,255,${.6 * w.sad})`; c.lineWidth = 2.2 * k; c.lineCap = 'round'; c.beginPath(); for (const q of this.rain) { const y = ((q[1] + t * .95 * q[2]) % 1) * (V.y1 + 60); c.moveTo(q[0], y); c.lineTo(q[0] - 3, y + 15 * k * q[2]); } c.stroke(); }
      if (w.calm > .02) for (const f of this.fire) { const a = w.calm * (.35 + .65 * Math.sin(t * 1.5 + f[2]) ** 2); c.fillStyle = `rgba(255,244,170,${a})`; c.beginPath(); c.arc(f[0] + Math.sin(t * .5 + f[2]) * 24, f[1] + Math.cos(t * .4 + f[2] * 2) * 16, 3.4 * k, 0, TAU); c.fill(); }
    },
    under() { },
    strokes(c, S) {                                                  // 획 자체가 마음에 따라 달라진다
      const { V, t } = S, k = S.k, w = this.w, W0 = S.lw; for (const st of S.all) { const P = st.p.map(p => [V.x(p[0]), V.y(p[1])]); if (P.length < 2) { ink(c, P, FR[4].color, W0); continue; } const g = S.grow(st);
        if (w.calm > .02) for (let i = 5; i >= 1; i--) { c.globalAlpha = w.calm * (.62 - i * .1); c.lineWidth = W0 * .6; c.strokeStyle = i % 2 ? '#d5f5ea' : '#8fdcc6'; c.lineCap = 'round'; c.beginPath(); P.forEach((p, j) => { const y = p[1] + i * V.rh * .42 + Math.sin(p[0] * .02 + t * 1.6 + i) * V.rh * .1; j ? c.lineTo(p[0], y) : c.moveTo(p[0], y); }); c.stroke(); c.globalAlpha = 1; }
        if (w.joy > .02) { const C = ['#7a4fd0', '#2f9bf0', '#2fbf6b', '#ffd23f', '#ff8a2e', '#f0452f']; c.lineCap = 'round'; c.lineJoin = 'round'; C.forEach((q, i) => { c.globalAlpha = w.joy; c.strokeStyle = q; c.lineWidth = W0 * .82; c.beginPath(); P.forEach((p, j) => j ? c.lineTo(p[0], p[1] + (5 - i) * W0 * .7 * w.joy) : c.moveTo(p[0], p[1] + (5 - i) * W0 * .7 * w.joy)); c.stroke(); }); c.globalAlpha = 1; }
        if (w.sad > .02) { c.globalAlpha = w.sad; for (let j = 0; j < P.length; j += Math.max(1, Math.round(P.length / 16))) { const f = (t * .55 + j * .37) % 1, y = P[j][1] + f * (V.y1 - P[j][1]); c.globalAlpha = w.sad * (1 - f * .6); Art.paper(c, [[P[j][0], y - 9 * k], [P[j][0] + 5 * k, y + 2 * k], [P[j][0], y + 7 * k], [P[j][0] - 5 * k, y + 2 * k]], '#d6e8ff', { grain: 0 }); } c.globalAlpha = 1; }
        ink(c, P, mix(mix(FR[4].color, '#f0452f', w.joy * .9), '#2b4f9e', w.sad * .8), W0 * (.7 + .3 * g)); }
    },
    front(c, S) { const w = this.w; if (w.joy > .05) for (const f of this.fl) Art.flower(c, f[0], f[1], f[2], f[3], ease.back(clamp(w.joy * 1.3 - .2)), f[4]); if (w.sad > .05) { const k = S.k, r = rng(4); for (let i = 0; i < 4; i++) { const x = S.W * (.15 + i * .24), y = at(this.near, x) + 34 * k, q = (S.t * .7 + i * .31) % 1; c.globalAlpha = w.sad * .8; c.beginPath(); c.ellipse(x, y, 40 * k, 9 * k, 0, 0, TAU); c.fillStyle = '#a9c4ee'; c.fill(); c.globalAlpha = w.sad * (1 - q); c.lineWidth = 2 * k; c.strokeStyle = '#e6f0ff'; c.beginPath(); c.ellipse(x, y, 34 * k * q, 7.5 * k * q, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; } } },
    target() { },
  },

  /* 5. 추운 밤: 선이 실이 되어 천 조각을 꿰맨다 */
  onion: {
    init(S) {
      const { W, H, V } = S, k = S.k; this.gy = S.short ? H - 8 : lerp(V.y1, H, .62); const b = V.y1 + V.rh * .5; this.near = ridge(W, b, 10 * k, 18, 51);
      this.L = layer(W, H, c => { Art.hill(c, ridge(W, V.y(V.lo + 2), V.rh * .5, 20, 13), H, '#5a4aa8', { grain: .5 }); Art.hill(c, ridge(W, V.y(V.lo + .6), V.rh * .4, 20, 29), H, '#7566c4', { grain: .5 }); Art.hill(c, this.near, H, '#dcd8f7', { line: '#a79be0', w: 5 * k, grain: .5 }); });
      const r = rng(5); this.st = Array.from({ length: 34 }, () => [r() * W, r() * V.y1 * .8, 1.4 + r() * 3.4, r() * 9]); this.snow = Array.from({ length: Math.round(W / 20) }, () => [r() * W, r(), .5 + r() * .8, r() * 9]);
      const cols = [FR[0], FR[3], FR[1], FR[3]], y0 = V.y(V.hi + .75), y1 = V.y(V.lo - .75), cl = (vivid) => layer(W, H, c => { for (let i = 0; i < 4; i++) { const a = V.x(i / 4) - (i ? 0 : 12 * k), b2 = V.x((i + 1) / 4) + (i === 3 ? 12 * k : 0), q = rng(60 + i), P = [[a - q() * 5, y0 + q() * 8], [b2 + q() * 5, y0 - 4 + q() * 8], [b2 + q() * 5, y1 + q() * 6], [a - q() * 5, y1 - 2 + q() * 8]]; Art.paper(c, P, vivid ? mix(cols[i].soft, cols[i].color, .22) : '#8d82c9', { shadow: i ? null : [0, 9 * k, 'rgba(10,5,50,.35)'], grain: 1 }); } });
      this.cloth0 = cl(false); this.cloth1 = cl(true); this.box = [V.x(0) - 12 * k, y0, V.x(1) + 12 * k, y1];
    },
    back(c, S) {
      const { W, H, V, t, p } = S, k = S.k, e = ease.io(p); sky(c, W, V.y1 + 40, [mix('#141040', '#3a2a78', e), mix('#4b3f98', '#b0699f', e)]); for (const s of this.st) { c.globalAlpha = .35 + .65 * Math.sin(t * 1.1 + s[3]) ** 2; c.fillStyle = '#fff3c8'; c.beginPath(); c.arc(s[0], s[1], s[2] * .55 * k, 0, TAU); c.fill(); } c.globalAlpha = 1; Art.moon(c, S.port ? W * .82 : W - Math.max(190, W * .2), Math.max(46, V.y0 * .52), clamp(V.y0 * .36, 24, 44 * App.u)); put(c, this.L, W, H);
      Art.glow(c, W / 2, V.y1, W * .75, '#ffbe6e', .55 * e);
      if (S.phase === 'story' || S.phase === 'end') return this.snowfall(c, S); const [a, y0, b, y1] = this.box; Art.marker(c, [[a - 22 * k, y0 - 8 * k], [(a + b) / 2, y0 + 1 * k], [b + 22 * k, y0 - 8 * k]], 5 * k, '#2a1f63', { seed: 3 }); put(c, this.cloth0, W, H); for (let i = 0; i < 4; i++) { const v = S.quilt ? S.quilt[i] : 0; if (v > .01) { c.save(); c.beginPath(); c.rect(i ? V.x(i / 4) : a - 9, y0 - 12, (i === 3 ? b + 9 : V.x((i + 1) / 4)) - (i ? V.x(i / 4) : a - 9), y1 - y0 + 26); c.clip(); put(c, this.cloth1, W, H, v); c.restore(); } }
      c.lineWidth = 2.6 * k; c.setLineDash([9 * k, 8 * k]); c.strokeStyle = 'rgba(255,255,255,.6)'; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(V.x(i / 4), y0 + 6 * k); c.lineTo(V.x(i / 4), y1 - 4 * k); c.stroke(); } c.setLineDash([]); this.snowfall(c, S);
    },
    snowfall(c, S) { const { W, H, t, p } = S, k = S.k; c.fillStyle = '#fff'; for (const s of this.snow) { const y = ((s[1] + t * .045 * s[2]) % 1) * H; c.globalAlpha = .75 * (1 - .75 * p); c.beginPath(); c.arc(s[0] + Math.sin(t * .8 + s[3]) * 12, y, 2.6 * k * s[2], 0, TAU); c.fill(); } c.globalAlpha = 1; },
    under() { },
    strokes(c, S) { const { V } = S, k = S.k; for (const st of S.all) { const P = st.p.map(p => [V.x(p[0]), V.y(p[1])]); ink(c, P, FR[st.f].color, S.lw * .84, { dash: [S.lw * 1.6, S.lw * .9] }); } },
    front(c, S) {
      const { W, V, t, p } = S, k = S.k, y = this.gy, hh = clamp(S.H - V.y1 + V.rh * .2, 56, 170 * App.u) * (S.short ? .9 : .92); if (S.phase === 'story' || S.phase === 'end') return; if (S.port) return;
      const xs = [.2, .79, .31, .68], who = ['tomato', 'garlic', 'carrot', 'potato'];
      who.forEach((id, i) => { const sing = S.singer === id ? S.mouth : 0; Rig.draw(c, id, W * xs[i], y, hh * .86, { mouth: sing || undefined, sq: Math.sin(t * 2.4 + i) * .012, up: sing ? 8 * k : 0, flip: i % 2 === 1 && id !== 'potato' }); });
    },
    target(c, S, q, x, y, r) { if (q.lit) return; const pu = 1 + .08 * Math.sin(S.t * 3.4 - q.u * 12); Art.button(c, x, y, r * .8 * pu, '#ffe27a', { line: '#d98a12' }); },
  },
};
