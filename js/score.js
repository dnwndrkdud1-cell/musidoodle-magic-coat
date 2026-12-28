/* 그림 → 음악. 가로는 시간, 세로는 음높이. 선이 지나간 칸마다 평균 높이를 읽어 도레미솔라로 옮긴다. */
const Score = (() => {
  /* 한 획을 칸별 평균 높이로 */
  function sample(st, n) {
    const P = st.p, sum = new Float64Array(n), cnt = new Float64Array(n), put = (u, v) => { const i = clamp(Math.floor(u * n), 0, n - 1); sum[i] += v; cnt[i]++; };
    if (P.length < 2) { put(P[0][0], P[0][1]); }
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], m = Math.max(1, Math.ceil(Math.abs(b[0] - a[0]) * n * 6)); for (let k = i === 1 ? 0 : 1; k <= m; k++) put(lerp(a[0], b[0], k / m), lerp(a[1], b[1], k / m)); }
    const out = new Array(n).fill(null); for (let i = 0; i < n; i++) if (cnt[i]) out[i] = sum[i] / cnt[i]; return out;
  }
  const span = st => { let a = 1, b = 0; for (const p of st.p) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); } return [a, b]; };
  /* 획들 → 음표 [{c 시작칸, n 길이, r 음높이줄, f 친구, s 획 번호}] */
  function notes(strokes, cells, o = {}) {
    const out = [], T = o.mel ? new Array(cells).fill(null) : null; if (T) for (const [c, n, r] of o.mel) for (let i = c; i < c + n; i++) T[i] = r;
    strokes.forEach((st, s) => {
      const [a, b] = span(st), dot = st.dot || (b - a) * cells < .45; let c0 = Math.floor(a * cells + .34), c1 = Math.ceil(b * cells - .34) - 1;
      if (dot) { c0 = c1 = clamp(Math.floor((a + b) / 2 * cells), 0, cells - 1); } else { c0 = clamp(c0, 0, cells - 1); c1 = clamp(Math.max(c0, c1), 0, cells - 1); }
      const V = sample(st, cells); let last = null, prev = null;
      for (let i = c0; i <= c1; i++) {
        let v = V[i]; if (v == null) { for (let k = 1; k < cells && v == null; k++) v = V[i - k] ?? V[i + k] ?? null; } if (v == null) continue;
        let r = prev != null && Math.abs(v - prev) < .62 ? prev : clamp(Math.round(v), 0, 14); if (T && T[i] != null && Math.abs(v - T[i]) <= (o.mag ?? 1.2)) r = T[i];
        if (last && last.r === r && !(o.split && o.split.has(i))) last.n++; else { last = { c: i, n: 1, r, f: st.f, s }; out.push(last); } prev = r;
      }
    });
    return slur(tidy(out.sort((x, y) => x.c - y.c || x.s - y.s), i => strokes[i].dot), (a, b) => a.s === b.s);
  }
  /* 한 붓에 그은 선은 이어 부른다: leg 앞 음에서 이어짐 · tie 다음 음으로 이어짐 */
  function slur(N, same) { for (const b of N) { const a = N.find(q => q.f === b.f && q.c + q.n === b.c && same(q, b)); if (a) { a.tie = 1; b.leg = 1; } } return N; }
  /* 겹친 음 정리. 같은 친구가 같은 자리에 덧그린 줄(한 줄 안쪽)은 먼저 그린 음만 남긴다.
     다른 친구의 음과 온음으로 오래 비비면 한쪽을, 한꺼번에 여럿이 울리면 모두를 조금 여리게(v) */
  function tidy(L, dot = () => 0) {
    const cells = L.reduce((a, n) => Math.max(a, n.c + n.n), 0), T = Array.from({ length: 5 }, () => Array.from({ length: cells }, () => [])), out = [];
    for (const n of L.slice().sort((a, b) => (a.s ?? 0) - (b.s ?? 0) || a.c - b.c)) {
      const G = T[n.f] || (T[n.f] = Array.from({ length: cells }, () => [])), free = i => G[i].every(r => dot(n.s) ? r !== n.r : Math.abs(r - n.r) > 1); let at = -1, len = 0;
      for (let i = n.c; i < n.c + n.n; i++) { if (!free(i)) continue; let j = i; while (j < n.c + n.n && free(j)) j++; if (j - i > len) { len = j - i; at = i; } i = j; }
      if (len * 2 < n.n || !len) continue; for (let i = at; i < at + len; i++) G[i].push(n.r); out.push({ ...n, c: at, n: len });
    }
    out.sort((x, y) => x.c - y.c || (x.s ?? 0) - (y.s ?? 0));
    for (const n of out) { let v = 1, k = 1; for (const q of out) { if (q === n || q.c >= n.c + n.n || q.c + q.n <= n.c) continue; if (q.c <= n.c) k++; const ov = Math.min(n.c + n.n, q.c + q.n) - Math.max(n.c, q.c), d = Math.abs(rowMidi(q.r) - rowMidi(n.r)); if (d === 2 && q.f !== n.f && ov > 1 && (q.c < n.c || q.c === n.c && q.r > n.r)) v = .6; } n.v = v * (k > 3 ? (3 / k) ** .5 : 1); }
    return out;
  }
  /* 저장된 작품의 음표 [[칸, 길이, 줄, 친구, 깜짝]] 를 초 단위로 풀어 놓는다 */
  const read = w => {
    const cd = (w.bars || 4) * 2 / w.cells, S = w.strokes.filter(s => !s.dot).map(s => [s.f, ...span(s).map(u => u * w.cells)]), N = tidy(w.notes.map(([c, n, r, f, boom], i) => ({ c, n, r, f, boom, s: i })), w.K && w.K.seeds ? () => 1 : undefined);
    return slur(N, (a, b) => S.some(([f, x, y]) => f === b.f && x < b.c - .15 && y > b.c + .15)).map(n => ({ ...n, t: n.c * cd, d: n.n * cd, m: rowMidi(n.r) }));
  };
  /* 센박은 조금 또렷하게, 사이 박은 여리게 */
  const lilt = t => { const x = (t + .01) % 2, on = q => x % q < .04; return on(2) ? 1.05 : on(1) ? 1 : on(.5) ? .95 : .9; };
  /* 친구가 걸어갈 길: 획 위에서는 달리고, 빈 곳은 폴짝 뛴다 */
  function track(strokes, N = 480) {
    const v = new Array(N + 1).fill(null), on = new Array(N + 1).fill(false);
    for (const st of strokes) { const V = sample(st, N + 1), [a, b] = span(st); let lastV = null; for (let i = Math.floor(a * N); i <= Math.ceil(b * N) && i <= N; i++) { if (V[i] != null) lastV = V[i]; if (lastV != null) { v[i] = on[i] && v[i] != null ? Math.max(v[i], lastV) : lastV; on[i] = true; } } }
    let i = 0; while (i <= N) { if (v[i] != null) { i++; continue; } let j = i; while (j <= N && v[j] == null) j++; const A = i > 0 ? v[i - 1] : null, B = j <= N ? v[j] : null, a = A ?? B ?? 5, b = B ?? A ?? 5, L = j - i; for (let k = i; k < j; k++) { const t = (k - i + 1) / (L + 1); v[k] = lerp(a, b, t) + (A != null && B != null ? Math.min(2.2, .5 + L / N * 9) * 4 * t * (1 - t) * .55 : 0); } i = j; }
    return { at(u) { const x = clamp(u) * N, k = Math.floor(x); return lerp(v[k], v[Math.min(N, k + 1)], x - k); }, on(u) { return on[Math.round(clamp(u) * N)]; }, slope(u) { return (this.at(u + .012) - this.at(u - .012)) / .024; } };
  }
  /* 손 떨림을 조금 다듬는다 */
  function smooth(P, k = 2) { let Q = P; for (let r = 0; r < k; r++) { if (Q.length < 4) return Q; Q = Q.map((p, i) => i === 0 || i === Q.length - 1 ? p : [(Q[i - 1][0] + p[0] * 2 + Q[i + 1][0]) / 4, (Q[i - 1][1] + p[1] * 2 + Q[i + 1][1]) / 4]); } return Q; }
  const pack = st => ({ f: st.f, ...(st.dot ? { dot: 1 } : {}), p: thin(st.p).map(p => [Math.round(p[0] * 1e4) / 1e4, Math.round(p[1] * 100) / 100]) });
  function thin(P, e = .0022) { if (P.length < 3) return P; const keep = [P[0]]; let l = P[0]; for (let i = 1; i < P.length - 1; i++) { if (Math.hypot(P[i][0] - l[0], (P[i][1] - l[1]) * .05) > e * 2) { keep.push(P[i]); l = P[i]; } } keep.push(P[P.length - 1]); return keep; }
  return { notes, tidy, read, lilt, track, span, smooth, pack, sample };
})();

/* 그림에서 나온 음 하나를 그 친구의 악기로 부른다. d: 적힌 길이(초) */
const sing = (g, n, t, d, v, p = 0) => Snd.note(g, FR[n.f].id, rowMidi(n.r), t, n.tie ? d + .03 : d * .95, v * (n.v ?? 1), p, n.leg ? { leg: 1 } : undefined);

/* 그림 악보: 선을 오선 위의 음표로 옮겨 그린다 */
const Staff = {
  step(r) { return [0, 1, 2, 4, 5][((r % 5) + 5) % 5] + 7 * Math.floor(r / 5); },          // 도=0 … (낮은 도 기준 온음계 칸)
  draw(c, W, H, notes, cells, o = {}) {
    const padL = Math.min(86, W * .13), padR = 16, gap = H / 13.6, mid = H * .45, L0 = mid + gap * 2, ink = o.ink || '#4d217d';
    let av = 0; notes.forEach(n => av += this.step(n.r)); av = notes.length ? av / notes.length : 10; const oct = av < 6 ? 7 : av > 15.5 ? -7 : 0;   // 낮은 도(C4)가 7
    for (let i = 0; i < 5; i++) Art.marker(c, [[8, L0 - i * gap], [W * .33, L0 - i * gap + .8], [W * .66, L0 - i * gap - .6], [W - 8, L0 - i * gap]], 1.9, rgba(ink, .42), { seed: 3 + i, step: 14 });
    const g = gap, X = padL * .42, Y = L0 - g; Art.marker(c, [[X + g * .1, Y + g * .1], [X - g * .55, Y - g * .15], [X - g * .5, Y + g * .75], [X + g * .35, Y + g * .95], [X + g * 1.05, Y + g * .1], [X + g * .7, Y - g * .95], [X - g * .4, Y - g * .95], [X - g * 1.15, Y + g * .2], [X - g * .7, Y + g * 1.35], [X + g * .4, Y + g * 1.3]].slice(0, 9).concat([[X + g * .3, Y + g * 1.35]]), g * .24, ink, { seed: 2, step: 3 });
    Art.marker(c, [[X - g * .9, Y - g * .5], [X + g * .35, Y - g * 2.4], [X + g * .6, Y - g * 3.6], [X + g * .15, Y - g * 4.1], [X - g * .15, Y - g * 3], [X + g * .15, Y - g * .5], [X + g * .4, Y + g * 1.9], [X - g * .1, Y + g * 2.4], [X - g * .45, Y + g * 1.95]], g * .24, ink, { seed: 4, step: 3 });
    const bars = o.bars || 4, x = u => padL + u * (W - padL - padR); for (let b = 1; b <= bars; b++) Art.marker(c, [[x(b / bars) - (b === bars ? 0 : 5), L0], [x(b / bars) - (b === bars ? 0 : 5), L0 - gap * 4]], b === bars ? 4 : 2, rgba(ink, .5), { seed: b, step: 12 });
    for (const n of notes) {
      const s = this.step(n.r) + oct - 7, y = L0 + gap - s * gap / 2, u = (n.c + .5) / cells, X = x(n.c / cells) + (x(1 / cells) - x(0)) * .5, E = x((n.c + n.n) / cells) - (x(1 / cells) - x(0)) * .4, col = FR[n.f].color, hit = o.u != null && o.u >= n.c / cells && o.u < (n.c + n.n) / cells;
      if (n.n > 1) { c.lineCap = 'round'; c.lineWidth = gap * .42; c.strokeStyle = rgba(col, .34); c.beginPath(); c.moveTo(X, y); c.lineTo(Math.max(X + 2, E), y); c.stroke(); }
      for (let q = 0; q >= s; q -= 2) if (q <= 0 && s <= 0) Art.marker(c, [[X - gap * .95, L0 + gap - q * gap / 2], [X + gap * .95, L0 + gap - q * gap / 2]], 1.9, rgba(ink, .5), { seed: 5 }); for (let q = 12; q <= s; q += 2) Art.marker(c, [[X - gap * .95, L0 + gap - q * gap / 2], [X + gap * .95, L0 + gap - q * gap / 2]], 1.9, rgba(ink, .5), { seed: 5 });
      const up = s < 6, k = hit ? 1.3 : 1; Art.paper(c, Art.oval(X, y, gap * .62 * k, gap * .47 * k, 9, 3, .04, -.32), col, { grain: .5 }); Art.marker(c, up ? [[X + gap * .52, y - gap * .1], [X + gap * .55, y - gap * 2.7]] : [[X - gap * .52, y + gap * .1], [X - gap * .52, y + gap * 2.7]], gap * .17, col, { seed: 6, step: 9 });
      if (o.names) { c.font = `${Math.round(clamp(gap * 1.15, 11, 17))}px Jua`; c.textAlign = 'center'; c.fillStyle = rgba(ink, .75); c.fillText(rowName(n.r), X, H - gap * .7); }
    }
  },
};
