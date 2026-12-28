/* 오려 붙인 색종이 + 어긋난 마커 선: 채소 친구들의 그림체로 세상을 그리는 도구 */
const Art = (() => {
  let grainTile;
  function grain(c) {
    if (!grainTile) {
      const n = 220, k = document.createElement('canvas'); k.width = k.height = n;
      const x = k.getContext('2d'), d = x.createImageData(n, n), r = rng(41);
      const base = new Float32Array(n * n); for (let i = 0; i < base.length; i++) base[i] = r() - .5;
      const at = (a, b) => base[((b + n) % n) * n + (a + n) % n];
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        // 종이 결: 가로로 조금 긴 얼룩
        const v = (at(i, j) + at(i + 1, j) + at(i - 1, j) + at(i + 2, j) * .7 + at(i, j + 1) * .6 + at(i, j - 1) * .6) / 2.6;
        const o = (j * n + i) * 4, dark = v < 0; d.data[o] = d.data[o + 1] = d.data[o + 2] = dark ? 30 : 255; d.data[o + 3] = Math.min(46, Math.abs(v) * 62);
      }
      x.putImageData(d, 0, 0); grainTile = k;
    }
    return c.createPattern(grainTile, 'repeat');
  }
  function trace(c, P, closed = true) { c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); if (closed) c.closePath(); }
  function spline(P, closed, step = 5) {
    const out = [], n = P.length, g = i => closed ? P[(i + n) % n] : P[clamp(i, 0, n - 1)];
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = g(i - 1), b = g(i), d = g(i + 1), e = g(i + 2), m = Math.max(2, Math.round(Math.hypot(d[0] - b[0], d[1] - b[1]) / step));
      for (let k = 0; k < m; k++) {
        const t = k / m, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map(q => .5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * t2 + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * t3)));
      }
    }
    if (!closed) out.push(P[n - 1].slice()); return out;
  }
  /* 색종이 조각 */
  function paper(c, P, col, o = {}) {
    if (o.shadow) { c.save(); c.translate(o.shadow[0], o.shadow[1]); trace(c, P); c.fillStyle = o.shadow[2] || 'rgba(40,14,80,.16)'; c.fill(); c.restore(); }
    trace(c, P); c.fillStyle = col; c.fill();
    if (o.grain !== 0) { c.save(); c.globalAlpha *= o.grain || 1; c.fillStyle = grain(c); c.fill(); c.restore(); }
  }
  /* 굵기가 조금씩 흔들리는 마커 선 */
  function marker(c, P, w, col, o = {}) {
    let S = o.raw ? P : spline(P, o.closed, o.step || Math.max(3, w * .8)); const r = rng(o.seed || 7);
    if (o.closed) { const k = Math.min(S.length, Math.round(S.length * (o.lap ?? .035))); S = S.concat(S.slice(0, k).map(p => [p[0] + w * .25, p[1] - w * .2])); }
    const n = S.length; if (n < 2) return; const N = Array.from({ length: Math.ceil(n / 7) + 3 }, () => r());
    const L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      const q = i / 7, qi = Math.floor(q), v = lerp(N[qi], N[qi + 1], q - qi);
      let ww = w / 2 * (.84 + .34 * v + .07 * (r() - .5)); if (o.taper) ww *= Math.min(1, .35 + Math.min(i, n - 1 - i) / (n * o.taper));
      L.push([S[i][0] - dy / l * ww, S[i][1] + dx / l * ww]); R.push([S[i][0] + dy / l * ww, S[i][1] - dx / l * ww]);
    }
    c.fillStyle = col; trace(c, L.concat(R.reverse())); c.fill();
    if (!o.taper) for (const p of [S[0], S[n - 1]]) { c.beginPath(); c.arc(p[0], p[1], w * .46, 0, TAU); c.fill(); }
  }
  const oval = (x, y, rx, ry, n = 12, seed = 1, amp = .05, rot = 0) => { const r = rng(seed), a0 = r() * TAU; return Array.from({ length: n }, (_, i) => { const a = a0 + i / n * TAU + (r() - .5) * .16, k = 1 + (r() - .5) * 2 * amp, X = Math.cos(a) * rx * k, Y = Math.sin(a) * ry * k; return [x + X * Math.cos(rot) - Y * Math.sin(rot), y + X * Math.sin(rot) + Y * Math.cos(rot)]; }); };
  const jig = (P, amp, seed = 3) => { const r = rng(seed); return P.map(p => [p[0] + (r() - .5) * 2 * amp, p[1] + (r() - .5) * 2 * amp]); };
  const move = (P, x, y, s = 1, rot = 0) => P.map(p => { const X = p[0] * s, Y = p[1] * s; return [x + X * Math.cos(rot) - Y * Math.sin(rot), y + X * Math.sin(rot) + Y * Math.cos(rot)]; });
  /* 스티커: 흰 바탕 + 어긋난 색종이 + 마커 테두리 */
  function sticker(c, line, fill, col, lcol, w, o = {}) {
    if (o.shadow) { trace(c, line.map(p => [p[0] + o.shadow[0], p[1] + o.shadow[1]])); c.fillStyle = o.shadow[2] || 'rgba(40,14,80,.16)'; c.fill(); }
    const S = spline(line, true, 6); if (o.white !== 0) { trace(c, S); c.fillStyle = o.white || '#fff'; c.fill(); }
    paper(c, fill, col, { grain: o.grain }); marker(c, line, w, lcol, { closed: true, seed: o.seed || 5, lap: o.lap });
  }

  /* ── 소품 ── */
  function star(c, x, y, r, col = '#ffd23f', rot = 0, seed = 2) { const q = rng(seed), P = []; for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i / 10 * TAU, k = (i % 2 ? .46 : 1) * r * (.92 + q() * .16); P.push([x + Math.cos(a) * k, y + Math.sin(a) * k]); } paper(c, P, col); }
  function cloud(c, x, y, s, o = {}) {
    const P = [[-92, 22], [-86, -8], [-52, -20], [-34, -50], [6, -56], [30, -34], [62, -38], [92, -8], [88, 24], [40, 34], [-40, 34]];
    const L = [[-98, 14], [-84, -16], [-54, -20], [-38, -52], [2, -62], [34, -40], [66, -40], [96, -10], [86, 22], [20, 32], [-60, 32]];
    paper(c, move(P, x - 5 * s, y + 5 * s, s), o.col || '#ffffff', { shadow: o.shadow === 0 ? null : [0, 7 * s, 'rgba(60,30,110,.1)'] }); marker(c, move(L, x, y, s), 4.6 * s, o.line || '#a99bdc', { closed: true, seed: 9, lap: 0 });
  }
  function flower(c, x, y, s, col, grow = 1, seed = 1, o = {}) {
    if (grow <= 0) return; const r = rng(seed), hgt = (34 + r() * 16) * s * grow, lean = (r() - .5) * 12 * s;
    marker(c, [[x, y], [x + lean * .3, y - hgt * .5], [x + lean, y - hgt]], 3.6 * s, o.stem || '#1f9d55', { seed });
    if (o.leaf !== 0) paper(c, move([[0, 0], [9, -9], [19, -8], [13, 1]], x + lean * .2, y - hgt * .32, s * grow, 0), o.leafc || '#5cc16f', { grain: .6 });
    const b = clamp((grow - .45) / .55); if (b <= 0) { paper(c, oval(x + lean, y - hgt, 5 * s, 7 * s, 7, seed), col); return; }
    const n = 5, R = 9.5 * s * b, cx = x + lean, cy = y - hgt; for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * .3; paper(c, oval(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 7.6 * s * b, 7 * s * b, 7, seed + i), col, { grain: .7 }); }
    c.beginPath(); c.arc(cx, cy, 5.4 * s * b, 0, TAU); c.fillStyle = o.heart || '#fff6cf'; c.fill();
  }
  function grass(c, x, y, s, col, seed = 1) { const r = rng(seed); for (let i = 0; i < 3; i++) { const a = (i - 1) * 7 * s, k = (13 + r() * 10) * s; marker(c, [[x + a, y], [x + a * 1.5, y - k * .6], [x + a * 2.2 + (r() - .5) * 5 * s, y - k]], 3.2 * s, col, { seed: seed + i }); } }
  function button(c, x, y, r, col, o = {}) {      // 단추
    const L = oval(x, y, r, r, 12, 4, .03), F = oval(x - r * .06, y + r * .08, r * .98, r * .96, 10, 8, .05); sticker(c, L, F, col, o.line || mix(col, '#2a1050', .35), Math.max(2, r * .13), { seed: 4 });
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.beginPath(); c.arc(x + a * r * .24, y + b * r * .24, r * .1, 0, TAU); c.fillStyle = o.hole || 'rgba(40,14,80,.55)'; c.fill(); }
  }
  function note(c, x, y, s, col, two = false, rot = 0) {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); paper(c, oval(0, 0, 11, 8.5, 9, 3, .05, -.35), col, { grain: .5 }); marker(c, [[9, -2], [10, -20], [11, -40]], 4, col, { seed: 3 });
    if (two) { paper(c, oval(32, -5, 11, 8.5, 9, 5, .05, -.35), col, { grain: .5 }); marker(c, [[41, -7], [42, -26], [43, -46]], 4, col, { seed: 4 }); paper(c, [[9, -42], [45, -49], [45, -39], [9, -32]], col, { grain: .5 }); }
    else marker(c, [[11, -40], [22, -32], [23, -20]], 4, col, { seed: 6, taper: .4 }); c.restore();
  }
  function sun(c, x, y, r, o = {}) {              // awake: 0 잠 → 1 깸
    const a = o.awake ?? 1, t = o.t || 0, L = oval(0, 0, r, r, 16, 6, .015), F = oval(-r * .05, r * .06, r * .99, r * .97, 13, 11, .035);
    c.save(); c.translate(x, y);
    c.save(); c.rotate(t * .12); const n = 12; for (let i = 0; i < n; i++) { const g = i / n * TAU, k = r * (1.2 + (i % 2 ? .02 : .08)), m = r * (i % 2 ? .16 : .3) * (.35 + .65 * a); marker(c, [[Math.cos(g) * k, Math.sin(g) * k], [Math.cos(g) * (k + m / 2), Math.sin(g) * (k + m / 2)], [Math.cos(g) * (k + m), Math.sin(g) * (k + m)]], r * .085, o.ray || '#ff8a1e', { seed: i + 1 }); } c.restore();
    sticker(c, L, F, o.col || '#ffc42e', o.line || '#f0562b', r * .075, { seed: 12 });
    const e = r * .34, ey = -r * .06, lw = r * .06;
    paper(c, oval(-r * .56, r * .22, r * .15, r * .1, 8, 3), '#ff8f6b', { grain: .5 }); paper(c, oval(r * .56, r * .22, r * .15, r * .1, 8, 5), '#ff8f6b', { grain: .5 });
    for (const q of [-1, 1]) {
      if (a < .5) marker(c, [[q * e - r * .15, ey], [q * e, ey + r * .1], [q * e + r * .15, ey]], lw, '#1a1020', { seed: 4 });
      else { const k = Math.min(1, (a - .5) * 2.4), L2 = oval(q * e, ey, r * .16, r * .2 * k, 12, 3, .02); trace(c, spline(L2, true, 4)); c.fillStyle = '#fff'; c.fill(); marker(c, L2, lw * .8, '#1a1020', { closed: true, seed: 3 }); c.beginPath(); c.ellipse(q * e + r * .03, ey + r * .02, r * .085, r * .11 * k, 0, 0, TAU); c.fillStyle = '#1a1020'; c.fill(); }
    }
    if (a < .5) { c.beginPath(); c.ellipse(0, r * .3, r * .07, r * (.06 + .02 * Math.sin(t * 2)), 0, 0, TAU); c.fillStyle = '#c0301a'; c.fill(); }
    else { const M = [[-r * .22, r * .22], [0, r * .27], [r * .22, r * .2], [r * .14, r * .42], [0, r * .5], [-r * .15, r * .42]]; trace(c, spline(M, true, 4)); c.fillStyle = '#fff'; c.fill(); marker(c, M, lw * .9, '#d5001c', { closed: true, seed: 2 }); }
    c.restore();
  }
  function moon(c, x, y, r, o = {}) { paper(c, oval(x, y, r, r, 15, 21, .025), o.col || '#ffe9a8', {}); for (const [a, b, k] of [[-.35, -.2, .16], [.25, .3, .22], [.3, -.38, .1]]) paper(c, oval(x + a * r, y + b * r, k * r, k * r * .85, 8, 5), o.dim || '#f7d880', { grain: .4 }); marker(c, oval(x + r * .06, y - r * .05, r, r, 14, 3, .012), r * .06, o.line || '#f2a516', { closed: true, seed: 5, lap: .02 }); }
  function bird(c, x, y, s, o = {}) {             // 참새. o.peck 0..1, o.fly 날갯짓 위상
    const f = o.flip ? -1 : 1, fly = o.fly; c.save(); c.translate(x, y); c.scale(s * f, s); if (o.rot) c.rotate(o.rot);
    const body = [[-30, -20], [-16, -38], [10, -40], [26, -28], [30, -12], [16, 2], [-10, 4], [-26, -6]];
    if (fly == null) { marker(c, [[-6, 2], [-6, 14], [-11, 18]], 3.4, '#1a1020', { seed: 1 }); marker(c, [[7, 2], [7, 14], [2, 18]], 3.4, '#1a1020', { seed: 2 }); }
    paper(c, [[-26, -14], [-52, -26], [-46, -8], [-24, -4]], '#8a5a35');
    trace(c, spline(body, true, 5)); c.fillStyle = '#fff'; c.fill(); paper(c, move(body, -2, 3, .97), o.col || '#c98f55'); paper(c, [[-8, -6], [22, -14], [14, 1], [-6, 3]], '#fff1da', { grain: .5 });
    marker(c, body, 3.8, '#7a4a28', { closed: true, seed: 3 });
    c.save(); c.translate(20, -28); c.rotate((o.peck || 0) * 1.05); c.translate(-20, 28);
    const hd = oval(24, -40, 17, 16, 11, 7, .03); trace(c, spline(hd, true, 4)); c.fillStyle = '#fff'; c.fill(); paper(c, oval(22, -40, 16.5, 15.5, 9, 5, .04), '#b5763f'); paper(c, oval(29, -36, 8, 7, 8, 5), '#fff1da', { grain: .4 }); paper(c, [[38, -42], [54, -36], [38, -31]], '#ff9d1c', { grain: .5 }); marker(c, hd, 3.6, '#7a4a28', { closed: true, seed: 8 });
    c.fillStyle = '#1a1020'; c.beginPath(); c.arc(29, -44, 3.4, 0, TAU); c.fill(); c.restore();
    c.save(); c.translate(-2, -26); c.rotate(fly == null ? .1 : -.5 + Math.sin(fly) * 1.05); paper(c, [[-4, -6], [14, 2], [-4, 14], [-34, 16], [-26, 2]], '#8a5a35'); marker(c, [[10, 2], [-8, 14], [-34, 17]], 3.2, '#5c351a', { seed: 5 }); c.restore();
    c.restore();
  }
  function house(c, x, y, s, o = {}) {            // o.lit 0..1
    c.save(); c.translate(x, y); c.scale(s, s);
    paper(c, [[-66, 0], [-62, -86], [60, -90], [66, 0]], '#fff3da', { shadow: [0, 6, 'rgba(60,20,90,.15)'] }); marker(c, [[-60, 2], [-64, -84], [62, -84], [62, 3]], 5, '#c9732c', { seed: 3, step: 9 });
    paper(c, [[-88, -78], [-4, -150], [86, -82]], '#ef6b3a'); marker(c, [[-92, -74], [-46, -114], [-2, -152], [44, -116], [92, -76]], 6, '#c2321c', { seed: 6 });
    paper(c, [[34, -140], [54, -142], [56, -108], [34, -122]], '#c2321c');
    paper(c, [[-44, 0], [-44, -52], [-12, -54], [-10, 0]], '#8a4fb0'); c.beginPath(); c.arc(-18, -26, 3, 0, TAU); c.fillStyle = '#ffd23f'; c.fill();
    const l = o.lit || 0; if (l > 0) glow(c, 30, -50, 92, '#ffd65a', .7 * l);
    paper(c, [[12, -34], [12, -68], [48, -70], [48, -34]], mix('#5b4a8c', '#ffd95a', l)); marker(c, [[11, -34], [12, -69], [48, -69], [49, -33], [12, -33]], 4, '#c9732c', { seed: 2, step: 9 }); marker(c, [[30, -68], [30, -34]], 3, '#c9732c', { seed: 4 }); marker(c, [[12, -51], [48, -52]], 3, '#c9732c', { seed: 5 });
    c.restore();
  }
  function tree(c, x, y, s, col = '#3fae67', line = '#1b7f4b', seed = 1) { marker(c, [[x, y], [x + 1 * s, y - 24 * s], [x, y - 46 * s]], 8 * s, '#8a5a35', { seed }); const P = oval(x - 3 * s, y - 72 * s, 32 * s, 38 * s, 9, seed, .09); paper(c, P, col); marker(c, oval(x + 2 * s, y - 75 * s, 32 * s, 38 * s, 11, seed + 3, .05), 4.4 * s, line, { closed: true, seed }); }
  function mini(c, x, y, s, o = {}) {             // 땅에서 튀어나오는 꼬마 감자
    const sq = o.sq || 0; c.save(); c.translate(x, y); c.scale(s * (1 + sq), s * (1 - sq)); if (o.rot) c.rotate(o.rot);
    marker(c, [[0, -44], [1, -54], [0, -62]], 4, '#1f9d55', { seed: 2 }); paper(c, [[0, -60], [14, -74], [20, -62], [8, -56]], '#5cc16f', { grain: .6 }); paper(c, [[0, -60], [-13, -72], [-19, -61], [-8, -56]], '#5cc16f', { grain: .6 });
    const L = oval(0, -24, 25, 23, 12, o.seed || 3, .035), F = oval(-2, -22, 25, 22, 9, (o.seed || 3) + 4, .06); sticker(c, L, F, o.col || '#ecd08e', '#c9930f', 3.8, { seed: 6 });
    c.fillStyle = '#1a1020'; if (o.shut) { marker(c, [[-13, -28], [-8, -25], [-3, -28]], 2.6, '#1a1020', { seed: 1 }); marker(c, [[5, -28], [10, -25], [15, -28]], 2.6, '#1a1020', { seed: 2 }); }
    else for (const q of [-8, 9]) { c.beginPath(); c.arc(q, -29, 6.4, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = '#1a1020'; c.stroke(); c.beginPath(); c.arc(q + 1, -28, 3.2, 0, TAU); c.fillStyle = '#1a1020'; c.fill(); }
    const m = o.mouth || 0; if (m > .05) { c.beginPath(); c.ellipse(1, -14, 5 + m * 3, 2 + m * 5, 0, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = '#e60020'; c.stroke(); } else marker(c, [[-6, -17], [1, -13], [8, -18]], 2.8, '#e60020', { seed: 3 });
    c.restore();
  }
  function hill(c, P, H, col, o = {}) {            // P: 능선, 아래로 H까지 채움
    const F = P.map((p, i) => [p[0] + (o.dx ?? -6), p[1] + (o.dy ?? 9)]); paper(c, [[F[0][0] - 60, H + 40], [F[0][0] - 60, F[0][1]], ...F, [F[F.length - 1][0] + 60, F[F.length - 1][1]], [F[F.length - 1][0] + 60, H + 40]], col, { grain: o.grain, shadow: o.shadow });
    if (o.line) marker(c, P, o.w || 5, o.line, { seed: o.seed || 4 });
  }
  function needle(c, x, y, s, rot = 0, o = {}) { c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); paper(c, [[0, 0], [8, -5], [96, -6], [104, 0], [96, 6], [8, 5]], '#f4f2ff', { shadow: [0, 5, 'rgba(20,8,60,.25)'] }); marker(c, [[2, 0], [50, 7], [98, 6]], 2.6, '#8f86c9', { seed: 2 }); c.beginPath(); c.ellipse(92, 0, 6, 2.6, 0, 0, TAU); c.fillStyle = '#5a4aa8'; c.fill(); c.restore(); }
  const glows = {};
  function glow(c, x, y, r, col, a = 1) { if (a <= .01) return; let k = glows[col]; if (!k) { k = glows[col] = document.createElement('canvas'); k.width = k.height = 96; const g = k.getContext('2d'), q = g.createRadialGradient(48, 48, 2, 48, 48, 48); q.addColorStop(0, rgba(col, 1)); q.addColorStop(.4, rgba(col, .42)); q.addColorStop(1, rgba(col, 0)); g.fillStyle = q; g.fillRect(0, 0, 96, 96); } const o = c.globalAlpha; c.globalAlpha = o * a; c.drawImage(k, x - r, y - r, r * 2, r * 2); c.globalAlpha = o; }
  return { glow, trace, spline, paper, marker, oval, jig, move, sticker, star, cloud, flower, grass, button, note, sun, moon, bird, house, tree, mini, hill, needle, grain };
})();
