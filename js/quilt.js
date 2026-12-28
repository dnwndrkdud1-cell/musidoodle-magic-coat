/* 조각보: 아이가 그린 노래 한 줄이 옷감 한 조각이 된다 */
const Quilt = {
  bbox(P) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of P) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } return [a, b, c, d]; },
  center(P) { let A = 0, x = 0, y = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], k = p[0] * q[1] - q[0] * p[1]; A += k; x += (p[0] + q[0]) * k; y += (p[1] + q[1]) * k; } return [x / (3 * A), y / (3 * A)]; },
  inset(P, d) { const [cx, cy] = this.center(P); return P.map(p => { const dx = cx - p[0], dy = cy - p[1], l = Math.hypot(dx, dy) || 1, k = Math.min(.3, d * 1.35 / l); return [p[0] + dx * k, p[1] + dy * k]; }); },
  /* 비스듬한 조각 안에서 그림이 잘리지 않는 네모 */
  fit(P, at, ph) { const B = this.bbox(P), h = B[3] - B[1], y0 = B[1] + h * (at - ph * .42), y1 = y0 + h * ph; let a = -1e9, b = 1e9; for (const y of [lerp(y0, y1, .2), lerp(y0, y1, .5), lerp(y0, y1, .85)]) { let lo = 1e9, hi = -1e9; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; if ((p[1] <= y) !== (q[1] <= y)) { const x = lerp(p[0], q[0], (y - p[1]) / (q[1] - p[1])); lo = Math.min(lo, x); hi = Math.max(hi, x); } } if (hi > lo) { a = Math.max(a, lo); b = Math.min(b, hi); } } if (a < -1e8) { a = B[0]; b = B[2]; } const w = b - a; return [a + w * .1, y0, w * .8, y1 - y0]; },
  row(P, y) { let lo = 1e9, hi = -1e9; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; if ((p[1] <= y) !== (q[1] <= y)) { const x = lerp(p[0], q[0], (y - p[1]) / (q[1] - p[1])); lo = Math.min(lo, x); hi = Math.max(hi, x); } } return hi > lo ? [lo, hi] : [this.bbox(P)[0], this.bbox(P)[2]]; },
  /* work: {strokes, f, heart} · o: {u 재생 위치, scale, glow, blank 색} */
  patch(c, P, work, o = {}) {
    const k = o.k || 1, F = FR[o.f ?? 0], B = this.bbox(P), w = B[2] - B[0], hh = B[3] - B[1]; Art.paper(c, P, work ? mix(F.soft, F.color, o.tint ?? .1) : (o.blank || '#f3effc'), { grain: .8, shadow: o.shadow });
    c.save(); Art.trace(c, P); c.clip();
    const R = o.fit ? this.fit(P, o.fit[0], o.fit[1]) : [B[0] + w * (o.px ?? .1), B[1] + hh * (o.py ?? .2), w * (1 - 2 * (o.px ?? .1)), hh * (o.ph ?? .6)];
    if (work) this.doodle(c, work.strokes, ...R, { lw: o.lw || clamp(Math.min(w, hh) * .06, 3, 12 * App.u), u: o.u });
    else { c.strokeStyle = 'rgba(77,33,125,.13)'; c.lineWidth = 1.6 * k; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(B[0], B[1] + hh * i / 6); c.lineTo(B[2], B[1] + hh * i / 6); c.stroke(); } }
    c.restore();
    const I = this.inset(P, 9 * k), heart = work && HEARTS.find(q => q.id === work.heart); c.setLineDash([9 * k, 7 * k]); c.lineWidth = 2.8 * k; c.lineCap = 'round'; c.strokeStyle = work ? (heart ? mix(heart.col, '#ffffff', .1) : '#ffffff') : 'rgba(77,33,125,.34)'; Art.trace(c, I); c.stroke(); c.setLineDash([]);
  },
  /* 저장된 획을 네모 안에 맞춰 그린다 */
  doodle(c, S, x, y, w, h, o = {}) {
    if (!S || !S.length) return; let lo = 99, hi = -99; for (const s of S) for (const p of s.p) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); } const m = (lo + hi) / 2, r = Math.max(hi - lo, 3.4); const X = u => x + u * w, Y = v => y + h / 2 - (v - m) / r * h, lw = o.lw || 6;
    for (const s of S) { const col = FR[s.f].color, P = s.p.map(p => [X(p[0]), Y(p[1])]), on = o.u != null && o.u >= s.p[0][0] - .01; if (s.dot || P.length < 2) { const R = lw * (s.boom ? 1.5 : .95); c.beginPath(); c.arc(P[0][0], P[0][1], R * 1.45, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.arc(P[0][0], P[0][1], R, 0, TAU); c.fillStyle = col; c.fill(); } else ink(c, P, col, lw * (on ? 1.18 : 1), { shadow: 0 }); }
  },
  /* 양파가 입는 코트 (양파 원화 좌표계). works: 다섯 조각 */
  coat(c, works, o = {}) {
    const L = [[84, 196], [150, 214], [206, 244], [265, 292], [306, 238], [364, 158], [410, 236], [446, 350], [486, 474], [410, 492], [318, 480], [222, 494], [120, 482], [6, 480], [28, 356], [52, 262]];
    const P = [[[84, 196], [150, 214], [206, 244], [265, 292], [258, 372], [150, 366], [40, 330], [52, 262]], [[265, 292], [306, 238], [364, 158], [410, 236], [440, 332], [350, 368], [258, 372]], [[40, 330], [150, 366], [146, 484], [6, 480], [28, 356]], [[150, 366], [258, 372], [350, 368], [346, 484], [222, 494], [146, 484]], [[350, 368], [440, 332], [446, 350], [486, 474], [410, 492], [346, 484]]];
    Art.trace(c, L.map(p => [p[0] - 3, p[1] + 10])); c.fillStyle = 'rgba(30,10,70,.18)'; c.fill(); P.forEach((q, i) => this.patch(c, q, works[i], { f: CHAPTERS[i].f, k: 1.15, fit: [.46, .56], lw: 9, u: o.u && o.u[i], blank: '#efeafb' }));
    Art.marker(c, L, 8.5, o.line || '#4d217d', { closed: true, seed: 6, step: 9 }); Art.marker(c, [[80, 194], [150, 212], [206, 242], [265, 290], [306, 236], [366, 156]], 20, '#ffc42e', { seed: 3, step: 7 }); Art.marker(c, [[82, 206], [148, 224], [204, 254], [264, 304]], 3.4, '#e08a12', { seed: 5 }); Art.button(c, 264, 306, 20, '#ff6b4a');
  },
};
