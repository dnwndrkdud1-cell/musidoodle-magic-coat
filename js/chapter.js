/* 한 장면의 흐름: 이야기 → 그리기 → 들어보기 → 연주하기 → 마무리 → 코트에 꿰매기 */
class Stage {
  geo(lo, hi, o = {}) {
    const { W, H, u: z } = App, [st, sr, sb, sl] = App.sa, port = W < H * .92, short = H < 480, k = clamp(Math.min(W * 1.12, H) / 740, .52, 1.3 * z), lab = sl + (port || short ? 30 : 44 * z), top = st + (short ? 52 : port ? 132 : 96 * z) + (o.top || 0), bot = sb + (short ? 78 : port ? 158 : 132 * z) + (o.bot || 0);
    const x0 = lab + (port ? 12 : 22), x1 = W - sr - (port ? 16 : 34), n = hi - lo + 1, y1 = H - bot; let y0 = top, rh = (y1 - y0) / n; if (rh > 66 * k + 8) { rh = 66 * k + 8; y0 = y1 - n * rh; }
    Object.assign(this, { W, H, port, short, k, t: App.t, lw: clamp(rh * .3, 8, 19 * z) }); this.V = { lo, hi, x0, x1, y0, y1, rh, lab, sl, x: u => x0 + u * (x1 - x0), y: v => y1 - (v - lo + .5) * rh, u: x => (x - x0) / (x1 - x0), v: y => (y1 - y) / rh + lo - .5 };
    this.fh = clamp(Math.min(rh * 2.15, H * .19), 50, 132 * z);
  }
  rows(c, a = 1, o = {}) {
    const V = this.V, k = this.k, W = this.W; c.save(); c.globalAlpha *= a; if (!o.nolines) for (let r = V.lo; r <= V.hi; r++) { const y = V.y(r), d = r % 5 === 0; c.beginPath(); c.moveTo(V.lab, y); c.lineTo(W, y); c.strokeStyle = o.dark ? `rgba(77,33,125,${d ? .34 : .18})` : `rgba(255,255,255,${d ? .72 : .4})`; c.lineWidth = d ? 2.4 : 1.6; c.stroke(); }
    const bars = o.bars || 4; for (let b = 0; b <= bars; b++) { const x = V.x(b / bars); c.beginPath(); c.moveTo(x, V.y0); c.lineTo(x, V.y1); c.strokeStyle = o.dark ? 'rgba(77,33,125,.2)' : 'rgba(255,255,255,.42)'; c.lineWidth = 1.8; c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.86)'; Art.trace(c, [[-5, V.y0 - 8 * k], [V.lab - 3, V.y0 - 5 * k], [V.lab, V.y1 + 6 * k], [-5, V.y1 + 9 * k]]); c.fill(); c.textAlign = 'center'; c.textBaseline = 'middle'; for (let r = V.lo; r <= V.hi; r++) { const hot = this.hotRow === r; c.font = `${clamp(V.rh * .5, 12, 22 * App.u)}px Jua, sans-serif`; if (hot) { Art.paper(c, Art.oval((V.sl + V.lab) / 2, V.y(r), V.rh * .42, V.rh * .4, 9, r + 1), '#ffc42e', { grain: .5 }); } c.fillStyle = hot || r % 5 === 0 ? INK : 'rgba(77,33,125,.58)'; c.fillText(rowName(r), (V.sl + V.lab) / 2 - 1, V.y(r) + 1); } c.textBaseline = 'alphabetic'; c.restore();
  }
  grow(st) { return st.born == null ? 1 : st === this.cur ? 0 : ease.out(clamp((App.t - st.born) / .7)); }
  /* 길 위의 친구 */
  runner(c, id, u, o = {}) {
    const V = this.V, tr = this.track; if (!tr) return; const x = V.x(u), y = V.y(tr.at(u)) - this.lw * .45, on = tr.on(u), sl = tr.slope(u) * V.rh / (V.x1 - V.x0); const mv = o.move ?? 1; this.ph = (this.ph || 0) + (on ? 11 : 7) * mv * (o.dt || .016) * 1.25;
    Rig.draw(c, id, x, y + (o.dy || 0), this.fh * (o.scale || 1), { run: mv * (on ? 1 : .35), ph: this.ph, tilt: clamp(-Math.atan(sl) * .35, -.32, .32), mouth: o.mouth, up: o.up || 0, sq: o.sq || 0, shadow: on ? 1 : 0, wave: on ? null : App.t * 9, blink: o.blink }); return [x, y];
  }
  hand(c, x, y, press = 0) { const s = clamp(this.k, .7, 1.15 * App.u) * (1 - press * .08), L = [[-6, 6], [-5, -5], [3, -8], [9, -1], [12, 24], [22, 20], [33, 24], [43, 31], [47, 49], [41, 74], [10, 77], [-7, 60], [-21, 43], [-14, 35], [-4, 42]]; c.save(); c.translate(x, y); c.rotate(-.28); c.scale(s, s); if (press > .1) { c.beginPath(); c.arc(1, 0, 20 + 10 * press, 0, TAU); c.fillStyle = `rgba(255,255,255,${.45 * press})`; c.fill(); } Art.trace(c, Art.spline(L.map(p => [p[0] + 3, p[1] + 8]), true, 4)); c.fillStyle = 'rgba(30,10,70,.2)'; c.fill(); Art.trace(c, Art.spline(L, true, 4)); c.fillStyle = '#fff'; c.fill(); Art.marker(c, L, 5, '#1a1020', { closed: true, seed: 3 }); Art.marker(c, [[12, 24], [14, 38]], 4, '#1a1020', { seed: 2 }); Art.marker(c, [[24, 26], [25, 38]], 4, '#1a1020', { seed: 4 }); c.restore(); }
}

class Chapter extends Stage {
  constructor(i) {
    super(); const L = Save.d.level, K = this.K = L === 'full' ? { ...CHAPTERS[i], say: CHAPTERS[i].say2 || CHAPTERS[i].say, play: CHAPTERS[i].play2 || CHAPTERS[i].play } : CHAPTERS[i]; this.i = i; this.f = K.f; this.id = FR[K.f].id; this.scene = Scenes[K.id]; this.cells = K.cells; this.strokes = []; this.given = []; this.targets = []; this.p = 0; this.pt = 0; this.phase = 'story'; this.line = 0; this.quilt = [0, 0, 0, 0]; this.lamps = new Array(32).fill(0); this.easy = L === 'easy'; const n = K.cells;
    if (K.dots) { this.mel = K.mel[L]; this.targets = K.dots[L].map(([c, v]) => ({ u: (c + .5) / n, v, c })); }
    if (K.roads) { this.given = K.given[L].map(([c, m, r]) => ({ f: K.f, given: 1, p: [[(c + .12) / n, r], [(c + m - .12) / n, r]] })); this.targets = [...K.stones[L], ...K.roads[L]].map(([c, m, r]) => ({ c, n: m, u: (c + m / 2) / n, v: r })).sort((a, b) => a.c - b.c); this.mel = [...K.given[L], ...K.stones[L], ...K.roads[L]]; }
    if (K.seeds) { this.targets = K.seeds.map(([c, v]) => ({ c, u: (c + .5) / n, v })); }
    if (K.turns) { const poly = m => { const P = []; for (const [c, q, r] of m) { P.push([(c + .22) / n, r]); if (q > 1) P.push([(c + q - .35) / n, r]); } P.push([(m[m.length - 1][0] + .8) / n, m[m.length - 1][2]]); return Score.smooth(P.flatMap((p, j) => j ? [[lerp(P[j - 1][0], p[0], .5), lerp(P[j - 1][1], p[1], .5)], p] : [p]), 1); }; this.given = K.turns.filter(t => !t.mine).map(t => ({ f: t.f, given: 1, p: poly(t.mel) })); this.targets = K.turns.filter(t => t.mine).flatMap(t => t.mel.flatMap(([c, q, r]) => q > 1 ? [{ c, u: (c + .4) / n, v: r }, { c: c + q - 1, u: (c + q - .5) / n, v: r }] : [{ c, u: (c + .5) / n, v: r }])); this.mel = K.turns.flatMap(t => t.mel); }
  }
  get all() { return this.cur ? [...this.given, ...this.strokes, this.cur] : [...this.given, ...this.strokes]; }
  notesAll() { const S = this.all, key = S.length + ':' + (this.ver || 0) + ':' + (this.cur ? this.cur.p.length : 0); if (this.nk !== key) { this.nk = key; this.nv = Score.notes(S, this.cells, { mel: this.mel, mag: this.K.mag }); } return this.nv; }
  resize() { const K = this.K, r = K.rows; this.geo(r[0], r[1], K.id === 'onion' && !App.short ? { bot: innerHeight < 480 ? 0 : 34 * App.u } : {}); drop(this.scene); this.scene.init(this); this.bench && this.layoutBench(); if (this.phase === 'card' && this.paint) requestAnimationFrame(this.paint); }
  enter() { this.resize(); this.story(this.K.story, () => this.toDraw(), 'story'); }
  leave() { this.halt(); this.quiet(); this.repB = null; Voice.stop(); }
  /* 이 장면이 켜 둔 반주와 비, 바람을 모두 거둔다 */
  quiet() { this.acc && this.acc.kill(); this.acc = null; if (this.mb) for (const q in this.mb) this.mb[q].kill(); this.mb = null; this.amb && this.amb.forEach(a => a.stop()); this.amb = null; }
  hide() { if (this.seq && this.phase === 'listen') this.halt(); else if (this.seq && this.phase === 'play' && this.K.id !== 'garlic') { this.halt(); this.toPlay(); } }
  halt() { if (this.seq) { this.seq.stop(); this.seq = null; } this.lv && this.lv.stop(); this.lv = null; this.playing = false; }

  /* ── 이야기 ── */
  story(lines, done, phase) {
    this.phase = phase; this.lines = lines; this.line = -1; this.after = done; App.ui.replaceChildren(h(`<div class="hud"><button class="r" data-a="home" aria-label="코트로 돌아가기">${IC.home}</button><span></span>${phase === 'story' ? `<button class="chip" data-a="skip">바로 그리기</button>` : ''}</div>`), this.cap = h(`<section class="cap" aria-live="polite"><span class="face"></span><div><b class="who"></b><p></p></div><button class="r say" data-a="say" aria-label="읽어 주기">${IC.say}</button><button class="r go" data-a="next" aria-label="다음">${IC.next}</button></section>`)); this.bind(); this.nextLine();
  }
  nextLine() { this.line++; const L = this.lines[this.line]; if (!L) return this.after(); this.lineAt = App.t; const who = L.who, f = FR.find(q => q.id === who), cap = this.cap; cap.style.setProperty('--c', f ? f.color : '#6a3aa0'); cap.classList.toggle('narr', !f); $('.who', cap).textContent = f ? f.name : ''; $('p', cap).textContent = L.text; const fc = $('.face', cap); fc.replaceChildren(); if (f) fc.append(faceCanvas(f.id, 92)); cap.classList.remove('pop'); void cap.offsetWidth; cap.classList.add('pop'); Voice.say(L.text, who); }
  bind() { for (const b of $$('[data-a]', App.ui)) b.onclick = e => { Snd.init(); this.act(b.dataset.a, b, e); }; }
  act(a, b) {
    if (this.repB && (a === 'listen' || a === 'perform')) return;      // 되풀이 감자를 다 심을 때까지 잠깐 기다린다
    if (a === 'home') return App.go(() => new Home(), '#4d217d'); if (a === 'next') { Snd.fx('blip', 6 + this.line); return this.nextLine(); } if (a === 'skip') { Voice.stop(); return this.toDraw(); } if (a === 'say') return Voice.say(this.phase === 'story' || this.phase === 'end' ? this.lines[this.line].text : this.sayText, this.phase === 'story' || this.phase === 'end' ? this.lines[this.line].who : 'onion', true);
    if (a === 'undo') return this.undo(); if (a === 'clear') return this.clear(); if (a === 'listen') return this.phase === 'listen' ? this.endListen() : this.listen(); if (a === 'perform') return this.toPlay(); if (a === 'help') { this.hintAt = App.t; this.hint = 1; Snd.fx('blip', 9); return Voice.say(this.K.learn, 'onion'); } if (a === 'repeat') return this.repeat(); if (a === 'again') { this.halt(); return this.toPlay(); } if (a === 'draw') { this.halt(); return this.toDraw(true); } if (a === 'pick') return this.pick();
  }

  /* ── 그리기 ── */
  toDraw(keep) {
    this.halt(); this.quiet(); this.phase = 'draw'; this.pt = keep ? this.p * .3 : 0; if (!keep) this.p = 0; this.idle = App.t; this.hint = 0; this.lamps.fill(0); const K = this.K; this.sayText = K.say; for (const s of this.strokes) { s.out = 0; s.pop = 0; }
    App.ui.replaceChildren(h(`<div class="hud"><button class="r" data-a="home" aria-label="코트로 돌아가기">${IC.home}</button><div class="goal"><b>${K.say}</b><span>${K.learn}</span></div><button class="r say" data-a="say" aria-label="읽어 주기">${IC.say}</button><button class="r" data-a="help" aria-label="어떻게 그리는지 보기">${IC.help}</button></div>`),
      h(`<div class="dock"><div class="grp"><button class="r" data-a="undo" aria-label="되돌리기">${IC.undo}</button><button class="r" data-a="clear" aria-label="처음부터 다시 그리기">${IC.redo}</button></div><div class="mid">${K.seeds ? `<button class="b rep" data-a="repeat" hidden>${IC.repeat}<span>한 번 더</span></button>` : ''}<button class="b ear" data-a="listen">${IC.play}<span>들어보기</span></button></div><button class="b main" data-a="perform">${IC.note}<span>연주하기</span></button></div>`));
    this.bind(); this.check(true); Voice.say(K.say, 'onion');
  }
  target4(x, y) { let best = null, bd = 1e9; const V = this.V; for (const q of this.targets) { if (q.lit) continue; const d = Math.hypot((V.x(q.u) - x), (V.y(q.v) - y) * 1.1); if (d < bd) { bd = d; best = q; } } return [best, bd]; }
  down(x, y, id) {
    if (this.phase === 'story' || this.phase === 'end') { if (App.t - this.lineAt > .5) this.act('next'); return; } if (this.phase === 'listen') this.endListen(); if (this.phase === 'play') return this.tap(null, x, y, true);
    if (this.phase !== 'draw' || this.pid != null) return; const V = this.V; if (y > V.y1 + V.rh * .8 || y < V.y0 - V.rh * 1.2) return; this.pid = id; this.idle = App.t; this.hint = 0;
    if (this.K.seeds) return this.seed(x, y); const u = clamp(V.u(x)), v = clamp(V.v(y), V.lo - .45, V.hi + .45); this.cur = { f: this.f, p: [[u, v]], born: App.t }; this.lv = Snd.live(this.id); this.tone(v);
  }
  tone(v) { const r = clamp(Math.round(v), this.V.lo, this.V.hi); this.hotRow = r; this.lv.to(r); }
  move(x, y, id) {
    if (this.phase === 'play' && this.pid === id) return; if (id !== this.pid) return; this.idle = App.t; if (this.K.seeds) return this.seed(x, y, true); if (!this.cur) return; const V = this.V, P = this.cur.p, l = P[P.length - 1], u = clamp(V.u(x)), v = clamp(V.v(y), V.lo - .45, V.hi + .45); if (Math.hypot((u - l[0]) * (V.x1 - V.x0), (v - l[1]) * V.rh) < 3) return; P.push([u, v]); this.ver = (this.ver || 0) + 1; this.tone(v); this.touch(u, v, l);
  }
  /* 이슬방울, 단추에 닿으면 바로 반짝 */
  touch(u, v, l) { if (this.K.roads) return; for (const q of this.targets) { if (q.lit) continue; const lo = Math.min(u, l ? l[0] : u) - .55 / this.cells, hi = Math.max(u, l ? l[0] : u) + .55 / this.cells; if (q.u >= lo && q.u <= hi && Math.abs(v - q.v) <= .95) { q.lit = 1; Snd.fx('pop', q.v | 0); Fx.burst(this.V.x(q.u), this.V.y(q.v), 'star', 6, { s: .34, v: 130 }); this.cheer = App.t; } } }
  up(x, y, id) {
    if (this.phase === 'play') return this.release(id); if (id !== this.pid) return; this.pid = null; this.hotRow = null; this.lv && this.lv.stop(); this.lv = null; if (this.K.seeds) return; const s = this.cur; this.cur = null; if (!s) return; const [a, b] = Score.span(s); if (s.p.length < 3 || (b - a) * this.cells < .3 && Math.abs(s.p[0][1] - s.p[s.p.length - 1][1]) < .5) { s.dot = 1; s.p = [s.p[0]]; } else s.p = Score.smooth(s.p, 2); s.born = App.t; this.strokes.push(s); this.ver = (this.ver || 0) + 1; this.check();
  }
  /* 감자는 칸에 맞춰 톡톡 심는다 */
  seed(x, y, drag) {
    const V = this.V, n = this.cells, [q, d] = this.target4(x, y), R = Math.max(40, V.rh * 1.05); if (q && d < R) return this.plant(q.c, q.v, q.boom); if (drag) return; const c = clamp(Math.floor(V.u(x) * n), 0, n - 1), v = clamp(Math.round(V.v(y)), V.lo, V.hi); if (this.strokes.some(s => s.c === c && s.p[0][1] === v)) return; this.plant(c, v);
  }
  plant(c, v, boom, quiet, b) { if (this.strokes.some(s => s.c === c && s.p[0][1] === v)) return; this.strokes.push({ f: this.f, dot: 1, c, boom: boom ? 1 : 0, b, p: [[(c + .5) / this.cells, v]], born: App.t }); this.ver = (this.ver || 0) + 1; const x = this.V.x((c + .5) / this.cells), y = this.V.y(v) + this.V.rh * .3; Fx.burst(x, y, 'bit', 5, { cols: ['#8a5226', '#b0743c', '#6fd07f'], s: .24, v: 120, up: 1 }); if (!quiet) { if (Snd.init()) { Snd.note(Snd.G, 'potato', rowMidi(v), Snd.now(), .3, .7); if (boom) Snd.note(Snd.G, 'timp', 43, Snd.now(), .6, .6); } } this.cheer = App.t; this.check(); }
  repeat() { const b = this.repB = Math.random(), S = this.strokes.filter(s => s.c < 8 && !s.boom), go = () => this.phase === 'draw' && this.repB === b;      // 심는 도중에 지우거나 나가면 거기서 멈춘다
    S.forEach((s, i) => setTimeout(() => { if (go()) this.plant(s.c + 8, s.p[0][1], 0, 0, b); }, i * 110)); this.rep = 1; $('.rep').hidden = true; setTimeout(() => { if (!go()) return; this.repB = null; this.targets.push({ c: this.K.boom, u: (this.K.boom + .5) / this.cells, v: 8, boom: 1 }); this.setGoal('마지막 자리에 깜짝 감자를 심어요', '조용하다가 갑자기 커지면 깜짝 놀라요'); this.check(); }, S.length * 110 + 260); }
  setGoal(a, b) { const g = $('.goal'); if (!g) return; $('b', g).textContent = a; $('span', g).textContent = b; this.sayText = a; g.classList.remove('pop'); void g.offsetWidth; g.classList.add('pop'); Voice.say(a, 'onion'); }
  unrep() { this.repB = null; this.rep = 0; this.targets = this.targets.filter(q => !q.boom); }
  undo() {
    const s = this.strokes.pop(); if (!s) return Snd.fx('no'); if (s.b) { this.strokes = this.strokes.filter(q => q.b !== s.b); this.unrep(); this.setGoal('도돌이표를 눌러 한 번 더 심어요', '똑같이 되풀이하면 리듬이 돼요'); }      // 되풀이를 되돌리면 도돌이표도 다시 나온다
    this.ver = (this.ver || 0) + 1; Snd.fx('tap'); this.idle = App.t; this.check(true);
  }
  clear() { if (!this.strokes.length) return Snd.fx('no'); this.strokes = []; this.ver = (this.ver || 0) + 1; if (this.K.seeds) { this.unrep(); this.setGoal(this.K.say, this.K.learn); } Snd.fx('page'); this.idle = App.t; this.check(true); }
  check(quiet) {
    const n = this.cells; let news = 0; for (const q of this.targets) { const was = q.lit; q.lit = 0;
      if (this.K.seeds) q.lit = this.strokes.some(s => s.c === q.c && s.p[0][1] === q.v) ? 1 : 0;
      else if (this.K.roads) { let hit = 0; for (const s of this.strokes) { const V = Score.sample(s, n), [a, b] = Score.span(s); for (let c = q.c; c < q.c + q.n; c++) { const cov = Math.min((c + 1) / n, b) - Math.max(c / n, a); if (V[c] != null && Math.abs(V[c] - q.v) <= 1.3 && (cov * n > .3 || s.dot)) hit++; } } q.lit = hit >= Math.max(1, q.n * .7) ? 1 : 0; }
      else for (const s of this.strokes) { for (let i = 0; i < s.p.length && !q.lit; i++) { const a = s.p[Math.max(0, i - 1)], b = s.p[i], lo = Math.min(a[0], b[0]) - .6 / n, hi = Math.max(a[0], b[0]) + .6 / n; if (q.u >= lo && q.u <= hi && Math.abs(lerp(a[1], b[1], .5) - q.v) <= 1.05) q.lit = 1; } }
      if (q.lit && !was) news++; }
    if (news && !quiet && this.K.roads) { Snd.fx('spark'); this.cheer = App.t; }
    const ok = this.targets.every(q => q.lit) && this.strokes.length > 0, d = $('.dock'); if (!d) return; $('[data-a=undo]', d).disabled = $('[data-a=clear]', d).disabled = !this.strokes.length; const L = $('[data-a=listen]', d), P = $('[data-a=perform]', d); L.disabled = !this.strokes.length && !this.given.length; P.disabled = !this.strokes.length; const rp = $('.rep', d);
    if (rp) { const need = this.targets.every(q => q.lit) && !this.rep; rp.hidden = !need; if (need && !quiet) this.setGoal('도돌이표를 눌러 한 번 더 심어요', '똑같이 되풀이하면 리듬이 돼요'); }
    const full = ok && (!this.K.seeds || this.rep && this.targets.some(q => q.boom)); L.classList.toggle('pulse', full && !this.heard); P.classList.toggle('pulse', full && !!this.heard); if (full && !this.full && !quiet) { Snd.fx('yay'); const V = this.V; for (const q of this.targets) Fx.burst(V.x(q.u), V.y(q.v), 'star', 3, { s: .3, v: 120 }); setTimeout(() => App.mode === this && this.phase === 'draw' && Voice.say('와, 다 그렸어요! 들어볼까요?', 'onion'), 500); } this.full = full;
  }
  hintPath() { const n = this.cells, u = c => (c + .5) / n; if (this.K.seeds) { const q = this.targets.find(q => !q.lit); return q ? { tap: [q.u, q.v] } : null; } if (this.K.roads) { const q = this.targets.find(q => !q.lit); return q ? { p: [[q.c / n + .01, q.v], [(q.c + q.n) / n - .01, q.v]] } : null; } if (this.K.turns) { const t = this.K.turns.find(t => t.mine && this.targets.some(q => !q.lit && q.c >= t.c && q.c < t.c + 6)); return t ? { p: this.targets.filter(q => q.c >= t.c && q.c < t.c + 6).map(q => [q.u, q.v]) } : null; } if (this.K.dots) { const i = this.targets.findIndex(q => !q.lit); return i < 0 ? null : { p: this.targets.slice(Math.max(0, i - 1)).map(q => [q.u, q.v]) }; } return { p: Array.from({ length: 12 }, (_, i) => [.12 + i * .066, 7 + Math.sin(i * .9) * 2.4]) }; }

  /* ── 들어보기 ── */
  schedule(vel, rounds = 1, extra) {
    const N = this.notesAll(), D = 8, out = [], cd = D / this.cells, G = this.gh = new Map();
    for (let r = 0; r < rounds; r++) N.forEach((n, i) => { const s = this.all[n.s], v = (typeof vel === 'function' ? vel(n, r) : vel) * Score.lilt(n.c * cd), id = r + ':' + i; if (v > 0) out.push({ t: r * D + n.c * cd, fn: (t, l, g) => { if (G.get(id) === 1) return; const q = [sing(g, n, t, n.n * cd, v)]; if (s && s.boom) q.push(Band.boom(g, t, v)); G.set(id, Band.all(q)); } }); });
    return out.concat(extra || []).sort((a, b) => a.t - b.t);
  }
  /* 아이가 직접 낸 음은 안내 가락에서 뺀다: 같은 음이 두 번 겹쳐 울리지 않게 */
  own(r, n) { const id = r + ':' + this.notesAll().indexOf(n), q = this.gh.get(id); if (q && q !== 1) q.stop(.03); this.gh.set(id, 1); }
  /* 지금 그림에 어울리는 화음표 */
  harm(st) { const cd = 8 / this.cells, b = this.notesAll().find(n => this.all[n.s] && this.all[n.s].boom); return Band.plan(st, this.notesAll().filter(n => n !== b).map(n => ({ t: n.c * cd, d: n.n * cd, m: rowMidi(n.r) })), 8, { boom: b ? b.c * cd : null }); }
  listen() {
    this.halt(); if (!Snd.init()) return; this.quiet(); Voice.stop(); this.phase = 'listen'; this.track = Score.track(this.all); this.vi = 0; this.round = 0; this.playing = true; for (const s of this.strokes) { s.out = 0; s.pop = 0; } this.lamps.fill(0); this.scene.birds && this.scene.birds.forEach(b => b.gone = 0); this.flee = false; this.acc = Snd.bus(Snd.G, .7);
    const st = this.K.style; this.seq = new Seq({ dur: 8, tail: 1.5, lead: .35, ev: this.schedule(.85), acc: st ? [{ st, plan: this.harm(st), bus: this.acc, x: .3 }] : null, fin: st ? { st, v: .8 } : null, onend: () => this.endListen(true) }); const b = $('[data-a=listen]'); if (b) { b.innerHTML = `${IC.stop}<span>멈추기</span>`; b.classList.remove('pulse'); }
  }
  endListen(done) { this.halt(); this.phase = 'draw'; this.heard = this.heard || done; this.u = 0; this.acc && this.acc.kill(); this.acc = null; this.flee = false; for (const s of this.strokes) { s.out = 0; s.pop = 0; } this.lamps.fill(0); this.quilt.fill(0); this.idle = App.t; const b = $('[data-a=listen]'); if (b) b.innerHTML = `${IC.play}<span>들어보기</span>`; this.pt = 0; this.check(true); if (done && this.full) Voice.say('이제 직접 연주해 볼까요?', 'onion'); }
  /* 화면이 음표를 만날 때 */
  noteOn(n, big) {
    const V = this.V, x = V.x((n.c + .1) / this.cells), y = V.y(n.r), s = this.all[n.s]; this.singT = App.t; this.singL = n.n * 8 / this.cells; this.singer = FR[n.f].id; this.sqT = App.t; if (this.K.seeds && s) { s.pop = .001; s.out = s.out || .001; for (const b of this.scene.birds) if (Math.random() < .6) b.hop = 1; if (s.boom) { this.flee = true; Snd.fx('fly'); Fx.burst(x, y, 'star', 16, { s: .5, v: 330 }); for (const b of this.scene.birds) Fx.burst(b.x, b.y - 20, 'feather', 3, { cols: ['#c98f55', '#8a5a35', '#fff1da'], s: .34, v: 120, g: 60, life: 1.6 }); this.shake = App.t; } }
    if (big) return; Fx.burst(x, y - this.lw, 'note', 1, { cols: [FR[n.f].color], s: .42, v: 60, lift: 90, g: 40, life: .9 });
  }
}
