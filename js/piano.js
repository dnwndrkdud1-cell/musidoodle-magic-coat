/* 피아노: 보면대에 놓인 내 그림에서 음이 떨어지고, 건반으로 받을 때마다 노래 목도리가 한 코씩 는다 */
const WHITE = [0, 2, 4, 5, 7, 9, 11], WNAME = ['도', '레', '미', '파', '솔', '라', '시'], WFR = [0, 1, 2, null, 3, 4, null], SHARP = [1, 1, 0, 1, 1, 1, 0];
const wMidi = i => 48 + 12 * Math.floor(i / 7) + WHITE[((i % 7) + 7) % 7];                  // 흰건반 번호(0 = 낮은 도) → 음높이
const PCOL = i => { const f = WFR[((i % 7) + 7) % 7]; return f == null ? '#a99bdc' : FR[f].color; };
/* gap: 이보다 가까운 음은 앞 음에 묶어 저절로 울린다 · win: 딱 / 좋아 (초) · lead: 떨어지는 시간 */
const PSTEP = [
  { name: '천천히', sub: '한 박에 한 음', speed: .8, gap: .9, win: [.17, .38], lead: 2.7 },
  { name: '보통', sub: '모든 음을 느리게', speed: .62, gap: .2, win: [.12, .27], lead: 2.3 },
  { name: '빠르게', sub: '노래 제 빠르기로', speed: 1, gap: .2, win: [.09, .2], lead: 1.8 },
];

/* ── 작품을 피아노 노래로 ── */
function songOf(w) {
  const bars = w.bars || 4, dur = bars * 2, N = Score.read(w), st = workStyle(w) || (w.K && w.K.moods ? 'joy' : null), n = Math.ceil(bars / 4);
  const pages = Array.from({ length: n }, (_, i) => { const a = i * 4 / bars, b = (i + 1) * 4 / bars; return { t: i * 8, dur: 8, f: w.f, S: n === 1 ? w.strokes : w.strokes.filter(s => { const m = s.p[Math.floor(s.p.length / 2)][0]; return m >= a && m < b; }).map(s => ({ ...s, p: s.p.map(p => [(p[0] - a) / (b - a), p[1]]) })), who: w.who ? w.who.slice(i * 4, i * 4 + 4) : null }; });
  return { key: w.kind === 'scene' ? 's:' + w.K.id : 'w:' + (w.id || w.title), title: w.title, by: w.by || null, who: w.who || null, f: w.f, dur, pages, parts: [{ t: 0, bars, st, plan: st ? workPlan(w, st, N) : null }], bg: w.K ? w.K.bg : '#cdbdf0', notes: N.map(({ t, d, r, f, boom, v }) => ({ t, d, r, f, boom, v })) };
}
/* 다섯 노래를 이어서 한 곡으로 */
function medley(L) {
  const S = L.map(songOf), by = [...new Set(L.map(w => w.by || null))], at = i => S.slice(0, i).reduce((a, s) => a + s.dur, 0);
  return { key: 'medley', title: '코트 메들리', by: by.length === 1 ? by[0] : null, who: by.length > 1 ? by : null, f: 3, dur: at(S.length), bg: '#cdbdf0', pages: S.flatMap((s, i) => s.pages.map(p => ({ ...p, t: p.t + at(i) }))), parts: S.flatMap((s, i) => s.parts.map(p => ({ ...p, t: p.t + at(i) }))), notes: S.flatMap((s, i) => s.notes.map(n => ({ ...n, t: n.t + at(i) }))) };
}
/* 칠 음 고르기: 맨 위 가락만 치고, 함께 울리는 음과 바로 뒤따르는 음(also)은 저절로 이어진다 */
function tapsOf(song, gap) {
  const N = song.notes.slice().sort((a, b) => a.t - b.t || b.r - a.r), out = []; let c = null;
  for (const n of N) { if (c && (n.t - c.t < gap || (n.f !== c.f && n.r < c.r && n.t < c.t + c.d * .6))) { c.also.push(n); continue; } c = { ...n, also: [] }; out.push(c); } return out;
}
const scarfSet = () => { const me = Save.me; return CHAPTERS.map(K => K.id !== 'onion' && me.piano['s:' + K.id] ? scarfCols(sceneOf(K, me.done[K.id] || demoWork(K), me.id)) : null); };
const scarfCols = w => tapsOf(songOf(w), .2).map(q => PCOL(Staff.step(q.r)));

/* 친구가 두른 목도리. 인형 원화 좌표계 */
const SCARF = { tomato: [46, 366, 356, 46], carrot: [70, 194, 300, 30], potato: [130, 438, 408, 44], onion: [58, 408, 284, 46], garlic: [60, 268, 388, 38] };
function scarfOn(c, id, cols) {
  const [xl, xr, y, th] = SCARF[id], n = clamp(Math.round((xr - xl) / (th * .62)), 6, 11), at = t => [lerp(xl - 6, xr + 6, t), y + Math.sin(t * Math.PI) * th * .55], C = i => cols[Math.floor(i / n * cols.length) % cols.length] || '#ffffff', ln = '#4d217d', lw = th * .11;
  const tx = lerp(xl, xr, .7), ty = y + th * .5, tl = th * 2.5, tw = th * .86, tail = (dx, rot, m) => { c.save(); c.translate(tx + dx, ty); c.rotate(rot); for (let i = 0; i < m; i++) Art.paper(c, [[-tw / 2, i * tl / m], [tw / 2, i * tl / m - 1], [tw / 2 + 1, (i + 1) * tl / m], [-tw / 2 - 1, (i + 1) * tl / m + 1]], cols[(i + 2) % cols.length] || '#fff', { grain: .6 }); for (let i = 0; i < 4; i++) Art.marker(c, [[-tw / 2 + tw * (i + .5) / 4, tl], [-tw / 2 + tw * (i + .5) / 4 + 1, tl + th * .34]], lw * 1.1, cols[i % cols.length] || '#fff', { seed: i + 1 }); Art.marker(c, [[-tw / 2, 0], [-tw / 2 - 1, tl], [tw / 2 + 1, tl], [tw / 2, 0]], lw, ln, { seed: 4, step: 9 }); c.restore(); };
  tail(th * .16, -.13, 4); for (let i = 0; i < n; i++) { const a = at(i / n), b = at((i + 1) / n); Art.paper(c, [[a[0], a[1] - th / 2], [b[0] + 1, b[1] - th / 2], [b[0] + 1, b[1] + th / 2], [a[0], a[1] + th / 2]], C(i), { grain: .6 }); }
  const T = [0, .2, .4, .6, .8, 1].map(at); Art.marker(c, T.map(p => [p[0], p[1] - th / 2]), lw, ln, { seed: 3 }); Art.marker(c, T.map(p => [p[0], p[1] + th / 2]), lw, ln, { seed: 6 }); Art.sticker(c, Art.oval(tx, y + th * .42, th * .5, th * .46, 10, 4, .04), Art.oval(tx - 2, y + th * .46, th * .5, th * .45, 9, 6, .05), C(n - 2), ln, lw, { seed: 5 });
}

const PCKEYS = matchMedia('(hover:hover) and (pointer:fine)').matches;      // 컴퓨터에서는 건반에 글쇠 이름을 함께 적는다
class Piano extends Stage {
  /* work: 한 곡 · works: 이어 칠 다섯 곡 · sew: 끝나면 꿰맬 조각 · back: 돌아갈 화면 */
  constructor(o = {}) {
    super(); const easy = Save.d.level === 'easy', p = Save.d.piano || {}; this.o = o; this.step = p.step ?? (easy ? 0 : 1); this.wait = p.wait ?? easy; this.duo = false; this.mate = null; this.wide = !easy;
    this.phase = 'pick'; this.song = null; this.fg = new Map(); this.kd = new Map(); this.words = []; this.fly = []; this.E = []; this.B = []; this.now = 0; this.t0 = App.t;
  }
  enter() { this.resize(); if (this.o.work) this.load(songOf(this.o.work)); else if (this.o.works) this.load(medley(this.o.works)); else this.pick(); }
  leave() { this.halt(); for (const id of [...this.fg.keys()]) this.off(id); Voice.stop(); this.eye && this.eye.disconnect(); if (Midi.on === this) Midi.on = null; }
  hide() { if (this.phase === 'play') this.ready(); }
  halt() { this.seq && this.seq.stop(); this.seq = null; this.pad && this.pad.stop(.12); this.pad = null; this.ab && this.ab.kill(); this.ab = null; }
  exit() { const o = this.o; if (this.song && !o.work && !o.works) return App.go(() => new Piano(), '#2b1352'); App.go(o.back || (() => new Home(o.sew != null ? { sew: o.sew } : {})), '#4d217d'); }

  /* ── 자리 잡기 ── */
  resize() {
    const { W, H, u: z } = App, [st, , sb] = App.sa, port = W < H * .92, short = !port && H < 640, k = clamp(Math.min(W * 1.12, H) / 740, .52, 1.3 * z); Object.assign(this, { W, H, port, short, k });
    this.kh = short ? clamp(H * .36, 108, H < 500 ? 150 : 172) : port ? clamp(H * .24, 150, 280) : clamp(H * .29, 170, 330 * z); this.yK = H - this.kh - sb;
    const pw = port ? W - 124 : short ? W * .5 : Math.min(W * .58, 900 * k), ph = short ? clamp(H * .135, 54, 82) : port ? clamp(H * .125, 84, 170) : clamp(H * .165, 96, 220 * z), py = st + (short ? 8 : port ? 72 : 96 * z);
    this.pp = [(W - pw) / 2 + (port ? 42 : 0), py, pw, ph]; this.rh = short ? 7 : clamp(10 * k, 8, 20); this.lid = py + ph + this.rh * 3 + (short ? 8 : 16 * k); this.top = this.lid + (short ? 4 : 8 * k);
    if (this.song) {
      this.keys(); this.paintStage();       // 화면을 돌리면 제목과 준비 창의 자리도 새로 잡는다
      const B = this.phase === 'play' && $('.phud'); if (B) { B.replaceWith(this.head()); this.bind(); } if (this.phase === 'ready' && $('.prd') && !$('.card')) this.ready();
    } else this.bg = layer(W, H, c => { sky(c, W, H, ['#2b1352', '#5b2ba2']); const r = rng(7); for (let i = 0; i < W / 26; i++) { c.fillStyle = `rgba(255,238,180,${.2 + r() * .5})`; c.beginPath(); c.arc(r() * W, r() * H, 1 + r() * 2.6, 0, TAU); c.fill(); } for (let i = 0; i < W / 130; i++) Art.note(c, r() * W, r() * H, (.5 + r() * .6) * k, 'rgba(255,255,255,.1)', r() < .4, (r() - .5) * .5); });
  }
  /* 노래에 맞는 건반 창. 넓은 노래는 가운데로 접어 여덟 건반에 담는다 */
  keys() {
    const S = this.T.map(q => Staff.step(q.r)), lo = Math.min(...S), hi = Math.max(...S), span = hi - lo + 1, dw = this.duo ? clamp(this.W * .22, 150, 320 * App.u) : 0, kw0 = this.W - dw, fit = Math.max(7, Math.floor(kw0 / (this.port || this.short ? 46 : 60))), n = clamp(span, 7, Math.min(fit, this.wide ? 22 : 8)); this.canWide = span > 8 && fit > 8;
    let a = 0; if (span <= n) { a = Math.floor(lo / 7) * 7; if (hi > a + n - 1) a = Math.max(0, lo - Math.floor((n - span) / 2)); } else { let best = -1; for (let i = 0; i + n <= 21; i++) { const c = S.filter(s => s >= i && s < i + n).length + (i % 7 === 0 ? .5 : 0); if (c > best) { best = c; a = i; } } }
    this.a = a; this.n = n; this.kw = kw0 / n; this.kr = kw0; this.used = new Set(this.song.notes.map(q => this.fold(Staff.step(q.r))));
    if (this.E && this.E.length) { for (const e of this.E) e.k = this.idx(e.q.r); for (const b of this.B) b.k = this.n + b.drum; }      // 치는 도중에 건반 수가 바뀌어도 내려오는 음이 제 건반을 찾아간다
  }
  fold(s) { let i = s - this.a; while (i < 0) i += 7; while (i >= this.n) i -= 7; return i; }
  idx(r) { return this.fold(Staff.step(r)); }
  lx(k) { return k < this.n ? (k + .5) * this.kw : this.kr + (this.W - this.kr) * (k - this.n + .5) / 2; }
  lw2(k) { return k < this.n ? this.kw : (this.W - this.kr) / 2; }
  pageAt(t) { const P = this.song.pages; let i = 0; while (i < P.length - 1 && t >= P[i + 1].t - .001) i++; return i; }
  /* 보면대 종이 위의 자리: 그림과 똑같은 비율 */
  spot(pg, u, r) { const [x, y, w, h] = this.pp, m = this.pmap[pg], s = this.short ? 4 : 10 * this.k; return [x + 12 + u * (w - 24), y + h / 2 - (r - m.mid) / m.rng * (h - s * 2 - this.lwP)]; }

  /* ── 노래 고르기 ── */
  pick() {
    this.phase = 'pick'; const me = Save.me, D = Save.d, own = [...CHAPTERS.map(K => me.done[K.id] && sceneOf(K, me.done[K.id], me.id)).filter(Boolean), ...D.album.filter(w => w.kind === 'relay' ? me.id ? (w.who || []).includes(me.id) : !D.kids.length : (w.by || null) === me.id)], five = CHAPTERS.map(K => sceneOf(K, me.done[K.id] || { ...demoWork(K), mood: K.moods ? 'joy' : null }, me.done[K.id] ? me.id : null));
    const pals = D.kids.filter(k => k.id !== me.id).flatMap(k => CHAPTERS.map(K => k.done[K.id] && sceneOf(K, k.done[K.id], k.id)).filter(Boolean)).slice(0, 60), rest = CHAPTERS.filter(K => !me.done[K.id]).map(K => ({ ...sceneOf(K, { ...demoWork(K), mood: K.moods ? 'joy' : null }, null), demo: 1, title: K.piece ? pieceName(K) : K.name }));
    App.ui.replaceChildren(h(`<div class="page pno"><header><button class="r" data-g="home" aria-label="코트로 돌아가기">${IC.home}</button><h1>피아노로 치기</h1></header><p class="lead3">그림에서 떨어지는 음을 건반으로 받아요. 칠수록 노래 목도리가 길어져요</p><div class="groups"></div></div>`)); $('[data-g=home]').onclick = () => { this.o = {}; App.go(() => new Home(), '#4d217d'); };
    const box = $('.groups'), cards = [], put = (t, L) => { if (!L.length) return; box.append(h(`<h2 class="gh">${t}</h2>`)); const G = h('<div class="grid"></div>'); for (const w of L) { const b = h('<button class="work"><canvas></canvas><b></b><small></small></button>'), rec = me.piano[this.recKey(w)]; $('b', b).textContent = w.title; $('small', b).textContent = [Save.name(w.by), w.demo ? '연습곡' : rec ? `목도리 ${rec.hit}코` : ''].filter(Boolean).join(', '); b.onclick = () => { Snd.init(); Snd.fx('blip', 8); this.eye && this.eye.disconnect(); this.load(songOf(w), w); }; G.append(b); cards.push([$('canvas', b), w]); } box.append(G); };
    const m = h('<button class="medl"><canvas></canvas><span><b>다섯 노래 이어 치기</b><small></small></span></button>'); $('small', m).textContent = Object.keys(me.done).length ? '내 코트의 노래를 한 곡으로 이어요' : '아직 비어 있는 노래는 연습곡으로 채워요'; box.append(m); { const cv = $('canvas', m), d = 2; cv.width = 300 * d; cv.height = 96 * d; const c = cv.getContext('2d'); c.scale(d, d); five.forEach((w, i) => Quilt.patch(c, [[4 + i * 59, 6 + i % 2 * 4], [61 + i * 59, 3 + i % 2 * 5], [60 + i * 59, 90 - i % 2 * 4], [3 + i * 59, 93 - i % 2 * 5]], w, { f: w.f, px: .12, py: .2, ph: .6, lw: 4, k: .6 })); } m.onclick = () => { Snd.init(); Snd.fx('blip', 8); this.load(medley(five)); };
    put('내 노래', own); put('친구 노래', pals); put('연습곡', rest); const M = new Map(cards), eye = window.IntersectionObserver ? new IntersectionObserver(L => { for (const e of L) if (e.isIntersecting) { Album.prototype.paint.call(this, e.target, M.get(e.target), null); eye.unobserve(e.target); } }, { root: $('.page'), rootMargin: '300px' }) : null; this.eye = eye; cards.forEach(q => eye ? eye.observe(q[0]) : Album.prototype.paint.call(this, q[0], q[1], null)); Voice.say('어떤 노래를 쳐 볼까요?', 'onion');
  }
  recKey(w) { return w.kind === 'scene' ? 's:' + w.K.id + (w.by && w.by !== Save.me.id ? '@' + w.by : '') : 'w:' + (w.id || w.title); }
  load(song, w) { this.song = song; if (w) song.key = this.recKey(w); else if (this.o.work) song.key = this.recKey(this.o.work); this.chart(); this.resize(); this.ready(); }
  chart() { this.T = tapsOf(this.song, PSTEP[this.step].gap); this.R = clamp(Math.round(22 * PSTEP[this.step].speed / this.song.dur), 1, 3); }

  /* ── 준비 ── */
  ready() {
    this.halt(); this.phase = 'ready'; this.auto = false; this.E = []; this.B = []; this.fly = []; this.words = []; this.now = -9; this.chain = 0; this.page = 0; const s = this.song;
    App.ui.replaceChildren(this.head(), h(`<section class="prd" style="top:${this.top}px;bottom:${this.port && this.H < 620 ? 12 : this.H - this.yK + 14}px"><div class="sheet"><div class="pl0">${this.port || this.short ? `<h2>${esc(s.title)}</h2>` : ''}<div class="seg spd" role="group" aria-label="빠르기">${PSTEP.map((p, i) => `<button data-p="${i}" aria-pressed="${i === this.step}">${p.name}</button>`).join('')}</div><p class="psub"></p><div class="tg"><button class="chip" data-g="wait" aria-pressed="${this.wait}">${IC.hand}<span>기다려 주기</span></button>${this.W >= 700 ? `<button class="chip" data-g="duo" aria-pressed="${this.duo}">${IC.people}<span>둘이서</span></button>` : ''}${this.canWide ? `<button class="chip" data-g="wide" aria-pressed="${this.wide}">${IC.piano}<span>넓은 건반</span></button>` : ''}${Midi.can ? `<button class="chip" data-g="midi" aria-pressed="${!!Midi.acc}">${IC.note}<span>진짜 피아노 연결</span></button>` : ''}</div></div><div class="foot"><button class="b" data-g="demo">${IC.play}<span>먼저 들어보기</span></button><button class="b main pulse" data-g="go">${IC.piano}<span>시작하기</span></button></div></div></section>`)); this.sub(); this.bind(); Midi.on = this;
    if (!this.said) { this.said = 1; Voice.say(`${s.title}. 건반을 마음껏 눌러 보고, 준비되면 시작해요`, 'onion'); }
  }
  head() { const s = this.song, who = Save.name(s.by) ? `${josa(Save.name(s.by), '이', '가')} 그린 노래` : s.who ? '우리 반이 함께 그린 노래' : '떨어지는 음을 건반으로 받아요'; return h(`<div class="hud phud"><button class="r" data-g="back" aria-label="돌아가기">${IC.back}</button>${this.port || this.short ? '<span></span>' : `<div class="goal"><b>${esc(s.title)}</b><span>${esc(who)}</span></div>`}${this.phase === 'play' ? `<button class="r" data-g="again" aria-label="처음부터 다시">${IC.redo}</button>` : `<button class="r say" data-g="say" aria-label="읽어 주기">${IC.say}</button><span class="r ghost"></span>`}</div>`); }
  sub() { const e = $('.psub'); if (e) e.textContent = `${PSTEP[this.step].sub}. ${this.wait ? '맞는 건반을 누를 때까지 음이 기다려요' : '노란 줄에 닿을 때 눌러요'}`; }
  keepSet() { Save.d.piano = { step: this.step, wait: this.wait }; Save.save(); }
  bind() {
    for (const b of $$('[data-p]')) b.onclick = () => { Snd.init(); Snd.fx('pop', 6 + +b.dataset.p); this.step = +b.dataset.p; this.keepSet(); this.chart(); this.keys(); this.paintStage(); $$('[data-p]').forEach(q => q.setAttribute('aria-pressed', q === b)); this.sub(); };
    for (const b of $$('[data-g]')) b.onclick = () => {
      const g = b.dataset.g; Snd.init(); if (g === 'back') { Snd.fx('tap'); return this.phase === 'ready' || this.phase === 'end' ? this.exit() : this.ready(); } if (g === 'say') return Voice.say(`${this.song.title}. ${$('.psub').textContent}`, 'onion', true); if (g === 'again') return this.play(this.auto); if (g === 'go') return this.play(false); if (g === 'demo') return this.play(true); Snd.fx('tap');
      if (g === 'wait') { this.wait = !this.wait; this.keepSet(); b.setAttribute('aria-pressed', this.wait); this.sub(); } if (g === 'wide') { this.wide = !this.wide; b.setAttribute('aria-pressed', this.wide); this.keys(); this.paintStage(); } if (g === 'midi') Midi.connect().then(ok => { b.setAttribute('aria-pressed', !!Midi.acc); if (!ok) b.remove(); });
      if (g === 'duo') { const set = v => { this.duo = v; b.setAttribute('aria-pressed', v); $('span', b).textContent = v && this.mate ? `북은 ${Save.name(this.mate)}` : '둘이서'; this.keys(); this.paintStage(); }; if (this.duo) { this.mate = null; return set(false); } if (Save.d.kids.length > 1) pickKid({ title: '북은 누가 칠까요?', none: '그냥 치기', done: id => { this.mate = id; set(true); } }); else set(true); }
    };
  }

  /* ── 연주 ── */
  play(auto) {
    if (!Snd.init()) return; this.halt(); Voice.stop(); const s = this.song, P = PSTEP[this.step], sp = P.speed, bt = 1 / sp; this.phase = 'play'; this.auto = auto; this.manual = this.wait && !auto; this.sp = sp; this.lead = P.lead; this.win = P.win; this.chain = this.best = 0; this.words = []; this.fly = []; this.t0 = App.t; this.idle = App.t; this.cheer = null;
    this.E = []; this.B = []; for (let rd = 0; rd < this.R; rd++) { this.T.forEach((q, i) => this.E.push({ T: (rd * s.dur + q.t) / sp, D: q.d / sp, k: this.idx(q.r), i, rd, q, hit: 0 })); if (this.duo) for (const p of s.parts) { const bp = p.st ? Band.beats(p.st) : 2; for (let i = 0; i < p.bars * bp; i++) this.B.push({ T: (rd * s.dur + p.t + i * 2 / bp) / sp, D: .2, k: this.n + (i % bp ? 1 : 0), drum: i % bp ? 1 : 0, rd, hit: 0 }); } }
    this.total = this.R * s.dur / sp; this.lead0 = Math.max(P.lead + .4, bt * 2.4); this.now = -this.lead0; this.nx = 0; this.barAt = -1; App.ui.replaceChildren(this.head(), h('<div class="count" aria-hidden="true"></div>')); this.bind(); this.ab = Snd.bus(Snd.G, this.duo ? .6 : .7);
    if (this.manual) { this.B = []; return; }                          // 기다려 주기: 시계는 아이의 손이 돌린다
    const ev = [-2, -1].map(i => ({ t: i * bt, fn: (w, l, g) => Snd.perc(g, 'wood', w, .46) })); for (let rd = 0; rd < this.R; rd++) for (const p of s.parts) if (p.st) ev.push(...Band.events(p.st, p.plan, this.ab, .45 + .3 * rd, rd * s.dur + p.t, sp));
    /* 못 친 음은 그림을 그린 친구가 제 악기로 작게 불러 준다. 아이가 치면 바로 비켜 준다(같은 음이 겹치지 않게). 한 바퀴 돌 때마다 더 작아진다 */
    const vg = [.34, .22, .15]; for (const e of this.E) { ev.push({ t: e.T, fn: (w, l, g) => { if (auto) { this.sing(e, w, g); return; } if (!e.hit) e.pal = Snd.note(g, FR[e.q.f].id, rowMidi(e.q.r), w, e.D * .9, vg[e.rd]); } }); for (const n of e.q.also) ev.push({ t: e.T + (n.t - e.q.t) / sp, fn: (w, l, g) => { if (n.t - e.q.t < .06 && !auto) return; Snd.note(g, n.f === e.q.f && (auto || e.hit > 0) ? 'potato' : FR[n.f].id, rowMidi(n.r), w, n.d / sp * .9, (auto || e.hit > 0 ? .62 : .24) * n.v); } }); } ev.sort((a, b) => a.t - b.t);
    const last = s.parts[s.parts.length - 1]; this.seq = new Seq({ dur: this.total, tail: 1.5, lead: this.lead0, ev, fin: last.st ? { st: last.st, v: .8 } : null, onend: () => { this.seq = null; auto ? this.ready() : this.finish(); } });
  }
  sing(e, w, g) { Snd.note(g, 'potato', rowMidi(e.q.r), w, e.D * .95, .85); if (e.q.boom) Band.boom(g, w, .8); }
  /* 건반을 눌렀을 때. 틀려도 그 건반 소리가 날 뿐 벌점은 없다 */
  hitKey(k) {
    if (this.phase !== 'play' || this.auto) return null; if (this.seq) this.now = this.seq.pos;      // 화면이 느려도 누른 순간의 시각으로 가린다
    const L = k >= this.n ? this.B : this.E; let b = null, bd = 9;
    if (this.manual) { b = this.E[this.nx]; if (!b || b.k !== k || b.T - this.now > 1.6) return null; bd = 0; this.now = Math.max(this.now, b.T); }
    else for (const e of L) { if (e.hit > 0 || e.k !== k) continue; const d = Math.abs(e.T - this.now); if (d < bd) { bd = d; b = e; } if (e.T - this.now > 1) break; }
    if (!b || bd > this.win[1]) return null; b.hit = bd <= this.win[0] ? 2 : 1; b.at = App.t; if (b.pal) b.pal.stop(.025); this.idle = App.t; const x = this.lx(k), y = this.yK; this.words.push({ x, y: y - 26 * this.k, s: b.hit > 1 ? '딱!' : '좋아!', t: App.t, c: b.hit > 1 ? '#ffd23f' : '#ffffff' }); if (this.words.length > 6) this.words.shift(); Fx.burst(x, y - 6, 'star', b.hit > 1 ? 7 : 3, { s: .34, v: 170 }); Fx.burst(x, y - 6, 'bit', 5, { cols: [this.col(b), '#fff'], s: .34, v: 200 });
    if (b.drum == null) { this.chain++; this.best = Math.max(this.best, this.chain); this.jump = App.t; const c = this.cell(b); this.fly.push({ x0: x, y0: y - 30 * this.k, x1: (c[0] + c[2]) / 2, y1: c[1] + this.rh / 2, t: App.t, col: this.col(b), e: b }); if (this.chain % 8 === 0) { this.cheer = { s: `${this.chain}번 이어서!`, t: App.t }; Fx.burst(this.port ? this.W / 2 : (this.pp[0] + this.pp[2] + this.W) / 2, this.port ? this.lid : this.pp[1], 'petal', 14, { s: .5, v: 300 }); Snd.fx('spark'); } if (this.manual) this.advance(b); } return b;
  }
  advance(b) { const g = Snd.G, t = Snd.now(); for (const n of b.q.also) if (n.t - b.q.t >= .06) Snd.note(g, n.f === b.q.f ? 'potato' : FR[n.f].id, rowMidi(n.r), t + (n.t - b.q.t) / this.sp, n.d / this.sp * .9, .55); const T = b.rd * this.song.dur + b.q.t, p = this.song.parts.reduce((a, q) => b.q.t >= q.t - .001 ? q : a); if (p.plan) { const i = Math.floor((b.q.t - p.t + .001) / p.plan.d), c = p.plan[Math.min(p.plan.length - 1, i)], bar = Math.floor((T + .001) / 2) + c.n; if (b.q.boom) { if (this.pad) this.pad.stop(.03); this.pad = null; this.barAt = -1; } else if (bar !== this.barAt) { this.barAt = bar; if (this.pad) this.pad.stop(.22); this.pad = Band.bow(this.ab, c, t, 16, .4, .16); Snd.note(this.ab, 'harp', c.lo + 12, t, .8, .36); } } this.nx++; if (this.nx >= this.E.length) { this.last = b.T + b.D + .9; } }
  col(e) { return e.drum != null ? (e.drum ? '#4db3f0' : '#f0563a') : PCOL(this.a + e.k); }
  /* 화면이 진행을 따라간다 */
  tick(dt) {
    if (this.manual) { const e = this.E[this.nx]; this.now = e ? Math.min(this.now + dt, e.T) : this.now + dt; if (!e && this.now > this.last) return this.finish(); } else if (this.seq) this.now = this.seq.pos;
    if (this.auto) for (const e of this.E) { if (!e.hit && this.now >= e.T) { e.hit = 2; e.at = App.t; this.kd.set(e.k, App.t + Math.min(e.D * .8, .5)); this.jump = App.t; const c = this.cell(e); this.fly.push({ x0: this.lx(e.k), y0: this.yK - 30 * this.k, x1: (c[0] + c[2]) / 2, y1: c[1] + this.rh / 2, t: App.t, col: this.col(e), e }); } }
    else if (!this.manual) for (const L of [this.E, this.B]) for (const e of L) { if (e.T > this.now) break; if (!e.hit && this.now > e.T + this.win[1]) { e.hit = -1; if (e.drum == null) this.chain = 0; } }
    const c = $('.count'), n = this.now * this.sp, q = n < -2.02 || n > .5 ? '' : n < -1 ? '하나' : n < -.02 ? '둘' : ''; if (c && !this.manual && c.dataset.q !== q) { c.dataset.q = q; if (q) { c.textContent = q; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } }
  }
  finish() {
    if (this.phase !== 'play') return; this.halt(); this.phase = 'end'; const hit = this.E.filter(e => e.hit > 0).length, all = this.E.length, me = Save.me, s = this.song, old = me.piano[s.key]; me.piano[s.key] = { n: (old ? old.n : 0) + 1, hit: Math.max(hit, old ? old.hit : 0), all, step: this.step, at: Date.now() }; Save.log('piano', { song: s.title, step: this.step, hit, all, ...(this.mate ? { with: this.mate } : {}) }); Snd.fx('yay'); setTimeout(() => Snd.fx('clap'), 500); Fx.rain(this.W, 70); this.et = App.t;
    const cells = this.E.filter(e => e.rd === (this.R - 1)).map(e => [PCOL(this.a + e.k), WNAME[(this.a + e.k) % 7], this.E.some(q => q.i === e.i && q.hit > 0)]), kid = Save.kid(me.id), more = this.step < 2 || this.wait;
    App.ui.replaceChildren(h(`<section class="card"><div class="sheet poster"><canvas></canvas><div><p class="lead">${esc(s.title)}</p><h2>노래 목도리가 완성됐어요</h2><p class="pcount">${hit === all ? `${all}코를 모두 내 손으로 떴어요!` : `${all}코 가운데 ${hit}코를 내 손으로 떴어요. 나머지는 친구가 떠 줬어요`}</p><div class="acts"><button class="b main" data-e="next">${IC.check}<span>${this.o.sew != null ? '코트에 꿰매러 가기' : this.o.work || this.o.works ? '돌아가기' : '다른 노래 치기'}</span></button><button class="b" data-e="again">${IC.redo}<span>다시 치기</span></button>${more ? `<button class="b" data-e="up">${IC.note}<span>${this.wait ? '박에 맞춰 치기' : this.step ? '제 빠르기로 치기' : '모든 음 치기'}</span></button>` : ''}<button class="b" data-e="png">${IC.save}<span>목도리 그림 저장</span></button></div></div></div></section>`));
    const cv = $('.poster canvas'); cv.width = 900; cv.height = 1000; scarfPoster(cv.getContext('2d'), 900, 1000, { f: s.f, cells, title: s.title, names: [kid && kid.name, Save.name(this.mate)].filter(Boolean) }); Voice.say(hit === all ? '우아, 모두 내 손으로 떴어요!' : '노래 목도리가 완성됐어요!', 'onion');
    $$('[data-e]').forEach(b => b.onclick = () => { if (App.busy) return; const x = b.dataset.e; Snd.init(); Snd.fx('tap'); if (x === 'next') this.exit(); if (x === 'again') this.play(false); if (x === 'up') { if (this.wait) this.wait = false; else this.step++; this.keepSet(); this.chart(); this.keys(); this.paintStage(); this.play(false); } if (x === 'png') cv.toBlob(async q => saved(await saveFile(`${clean(s.title)} 목도리.png`, q), '목도리 그림을 저장했어요'), 'image/png'); });
  }

  /* ── 손 ── */
  at(x, y) {
    if (!this.song || y < this.lid || this.phase === 'end' || this.phase === 'pick') return null; if (this.duo && x > this.kr) return this.n + (x > (this.kr + this.W) / 2 ? 1 : 0);
    const q = x / this.kw, i = clamp(Math.floor(q), 0, this.n - 1); if (y > this.yK && y < this.yK + this.kh * .58) { const j = Math.round(q); if (j > 0 && j < this.n && Math.abs(q - j) < .28 && SHARP[(this.a + j - 1) % 7]) { const due = this.phase === 'play' && this.E.some(e => !e.hit && e.k === i && Math.abs(e.T - this.now) < this.win[1]); if (!due) return -j; } } return i;     // 음수는 검은건반
  }
  press(id, k) {
    const m = k < 0 ? wMidi(this.a - k - 1) + 1 : wMidi(this.a + k); if (k >= this.n) { const e = this.hitKey(k); Snd.perc(Snd.G, k > this.n ? 'jjak' : 'kung', Snd.now(), (e ? .92 : .66) * (k > this.n ? .78 : 1)); this.fg.set(id, { k, s: { stop() { } } }); return; }
    const e = k >= 0 ? this.hitKey(k) : null; let s; if (e) { s = Snd.key(rowMidi(e.q.r), .9, clamp(e.D * .92, .35, 3)); for (const n of e.q.also) if (n.t - e.q.t < .06) Snd.note(Snd.G, n.f === e.q.f ? 'potato' : FR[n.f].id, rowMidi(n.r), Snd.now(), n.d / this.sp * .9, .6 * n.v); if (e.q.boom) Band.boom(Snd.G, Snd.now(), .8); } else { s = Snd.key(m, this.phase === 'play' ? .42 : .8, .3); if (this.phase === 'play' && !this.auto) this.miss = App.t; } this.fg.set(id, { k, s }); this.kd.set(k, Infinity);
  }
  off(id) { const q = this.fg.get(id); if (!q) return; q.s.stop(); this.fg.delete(id); if (![...this.fg.values()].some(v => v.k === q.k)) this.kd.delete(q.k); }
  down(x, y, id) { const k = this.at(x, y); if (k != null) this.press(id, k); }
  move(x, y, id) { const q = this.fg.get(id); if (!q) return; const k = this.at(x, Math.max(y, this.lid)); if (k == null || k === q.k || q.k >= this.n || k >= this.n) return; this.off(id); this.press(id, k); }
  up(x, y, id) { this.off(id); }
  key(e, dn) {
    if (!this.song || this.phase === 'end' || /INPUT|TEXTAREA/.test(e.target.tagName || '')) return; const W = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote'].indexOf(e.code), B = { KeyW: 1, KeyE: 2, KeyR: 3, KeyT: 4, KeyY: 5, KeyU: 6, KeyI: 7, KeyO: 8, KeyP: 9 }[e.code], c0 = Math.max(0, Math.min(...this.used)); let k = null;
    if (W >= 0) k = W + (this.n > 11 ? c0 : 0); else if (B && B < this.n && SHARP[(this.a + B - 1) % 7]) k = -B; else if (this.duo && (e.code === 'Space' || e.code === 'Enter') && this.phase === 'play') k = this.n + (e.code === 'Enter' ? 1 : 0); if (k == null || k >= this.n + (this.duo ? 2 : 0) || (k >= this.n && W >= 0)) return; e.preventDefault(); const id = 'k' + e.code; if (dn) { if (!e.repeat && !this.fg.has(id)) { Snd.init(); this.typed = 1; this.press(id, k); } } else this.off(id);
  }
  /* 디지털 피아노에서 온 음 */
  midi(m, on) { if (!this.song || this.phase === 'end') return; const id = 'm' + m; if (!on) return this.off(id); if (this.fg.has(id)) this.off(id); const pc = ((m % 12) + 12) % 12, w = WHITE.indexOf(pc); Snd.init(); if (w < 0) { const h0 = Snd.key(m, .7); this.fg.set(id, { k: null, s: h0 }); return; } let best = null; for (let i = 0; i < this.n; i++) if ((this.a + i) % 7 === w && (best == null || Math.abs(wMidi(this.a + i) - m) < Math.abs(wMidi(this.a + best) - m))) best = i; if (best != null) this.press(id, best); }

  /* ── 그리기 ── */
  paintStage() {
    drop([this.bg, this.white, this.black, ...(this.pimg || [])]);
    const { W, H, k, yK, kh, lid, top } = this, [px, py, pw, ph] = this.pp, s = this.song; this.lwP = clamp(ph * .1, 5, 15 * App.u);
    this.pmap = s.pages.map(p => { let lo = 99, hi = -99; for (const q of p.S) for (const v of q.p) { lo = Math.min(lo, v[1]); hi = Math.max(hi, v[1]); } return { mid: (lo + hi) / 2, rng: Math.max(hi - lo, 3.4) }; }); this.pimg = []; this.trk = [];
    this.bg = layer(W, H, c => {
      const dark = s.bg === '#3a2f78'; sky(c, W, lid + 40, [mix(s.bg, '#ffffff', dark ? .1 : .32), mix(s.bg, '#ffffff', dark ? .3 : .62)]); const r = rng(19); for (let i = 0; i < W / 70; i++) { const x = r() * W, y = r() * lid; r() < .4 ? Art.star(c, x, y, (5 + r() * 6) * k, 'rgba(255,255,255,.4)', r() * 3, i) : (c.fillStyle = 'rgba(255,255,255,.3)', c.beginPath(), c.arc(x, y, (2 + r() * 4) * k, 0, TAU), c.fill()); }
      Art.paper(c, [[-10, lid], [W * .3, lid - 5 * k], [W * .7, lid - 3 * k], [W + 10, lid], [W + 10, H + 10], [-10, H + 10]], '#3a1b6b', { grain: .7, shadow: [0, -5 * k, 'rgba(30,10,70,.16)'] }); Art.marker(c, [[-10, lid + 1], [W * .3, lid - 4 * k], [W * .7, lid - 2 * k], [W + 10, lid + 1]], 7 * k, '#ffc42e', { seed: 4, step: 22 });
      for (let i = 0; i < this.n; i++) if (i % 2) { c.fillStyle = 'rgba(255,255,255,.035)'; c.fillRect(i * this.kw, top, this.kw, yK - top); } c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 2 * k; c.setLineDash([9 * k, 9 * k]); for (let i = 1; i < this.n; i++) { c.beginPath(); c.moveTo(i * this.kw, top + 6 * k); c.lineTo(i * this.kw, yK - 14 * k); c.stroke(); } c.setLineDash([]);
      if (this.duo) { c.fillStyle = 'rgba(16,6,40,.36)'; c.fillRect(this.kr, lid + 3 * k, W - this.kr, H - lid); Art.marker(c, [[this.kr, lid], [this.kr + 1, H]], 5 * k, '#ffc42e', { seed: 8, step: 24 }); }
      /* 보면대 */
      Art.paper(c, [[px - 16 * k, py + 10 * k], [px + pw + 15 * k, py + 7 * k], [px + pw + 24 * k, lid - 6 * k], [px - 24 * k, lid - 4 * k]], '#c9853f', { grain: .9, shadow: [0, 5 * k] }); Art.marker(c, [[px - 15 * k, py + 9 * k], [px - 23 * k, lid - 5 * k]], 4 * k, '#8a4a1c', { seed: 2, step: 12 }); Art.marker(c, [[px + pw + 14 * k, py + 7 * k], [px + pw + 23 * k, lid - 6 * k]], 4 * k, '#8a4a1c', { seed: 3, step: 12 });
      Art.paper(c, [[-6, yK - 11 * k], [W + 6, yK - 11 * k], [W + 6, yK + 8], [-6, yK + 8]], '#c2274b', { grain: .8 }); c.fillStyle = '#ffd23f'; c.fillRect(0, yK - 15 * k, W, 5 * k);
    });
    this.white = layer(W, H, c => { for (let i = 0; i < this.n; i++) this.keyArt(c, i, 0); }); this.black = layer(W, H, c => { for (let i = 1; i < this.n; i++) if (SHARP[(this.a + i - 1) % 7]) this.blackArt(c, i, 0); });
    if (this.duo) this.pads = [0, 1].map(q => { const w = (W - this.kr) / 2, s2 = Math.min(w * .96, kh * .98); return [layer(s2, s2, c => drumArt(c, s2, s2, q)), this.kr + w * (q + .5) - s2 / 2, yK + (kh - s2) / 2 - 4 * k, s2]; }); this.spr = {};
  }
  keyArt(c, i, dn) {
    const { kw, yK, kh, k } = this, x = i * kw, y = yK + (dn ? 5 * k : 0), b = yK + kh - (dn ? 3 : 11 * k), w = (this.a + i) % 7, f = WFR[w], on = this.used.has(i), F = f == null ? null : FR[f];
    Art.paper(c, [[x + 2, yK], [x + kw - 2, yK], [x + kw - 2, yK + kh + 6], [x + 2, yK + kh + 6]], '#cdbfe9', { grain: .4 }); Art.paper(c, [[x + 2, y - 4], [x + kw * .5, y - 4], [x + kw - 2, y - 4], [x + kw - 3, b - 3 * k], [x + kw * .5, b], [x + 3, b - 2 * k]], dn && F ? mix(F.soft, F.color, .28) : on ? '#fffdf8' : '#f3eefb', { grain: .5 });
    Art.marker(c, [[x + 2, y], [x + 3, b - 4 * k], [x + kw * .5, b], [x + kw - 3, b - 4 * k], [x + kw - 2, y]], clamp(3 * k, 2, 5), dn && F ? mix(F.color, '#2a1050', .3) : '#6a55a0', { seed: i + 2, step: 16 });
    const s = Math.min(kw * .7, kh * .3), cy = b - kh * (this.short ? .225 : .205) - s * .5, fs = clamp(Math.min(kw * .3, kh * .16), 14, 30 * App.u * .95); if (F && on) { Art.paper(c, Art.oval(x + kw / 2, cy, s * .52, s * .5, 12, i + 3, .03), F.soft, { grain: .5 }); c.save(); c.beginPath(); c.arc(x + kw / 2, cy, s * .52, 0, TAU); c.clip(); const q = { tomato: [.98, .56], carrot: [1.42, .52], potato: [1.02, .5], onion: [1.12, .52], garlic: [1.12, .5] }[F.id], hh = s * .92 * q[0]; Rig.draw(c, F.id, x + kw / 2, cy + hh * .5, hh, { shadow: 0, mouth: dn ? .9 : undefined }); c.restore(); Art.marker(c, Art.oval(x + kw / 2, cy, s * .52, s * .5, 12, i + 3, .02), clamp(3 * k, 2, 5), F.color, { closed: true, seed: 4 }); }
    c.fillStyle = F && on ? mix(F.color, '#2a1050', .35) : '#a99bcd'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${fs}px Jua, sans-serif`; c.fillText(WNAME[w], x + kw / 2, b - kh * .1); const oc = Math.floor((this.a + i) / 7) - 1; if (on && this.n > 7 && oc) { c.fillStyle = '#7a5aa6'; for (let q = 0; q < Math.abs(oc); q++) { c.beginPath(); c.arc(x + kw / 2 + (q - (Math.abs(oc) - 1) / 2) * 9 * k, oc > 0 ? b - kh * .1 - fs * .62 : b - kh * .1 + fs * .6, 2.6 * k, 0, TAU); c.fill(); } }
    if (this.typed || PCKEYS) { const L = 'ASDFGHJKL;\''[i - (this.n > 11 ? Math.min(...this.used) : 0)]; if (L) { c.fillStyle = 'rgba(77,33,125,.4)'; c.font = `${clamp(kw * .17, 12, 18)}px Jua, sans-serif`; c.textAlign = 'left'; c.fillText(L, x + 9 * k, b - 14 * k); } } c.textBaseline = 'alphabetic';
  }
  blackArt(c, j, dn) { const { kw, yK, kh, k } = this, x = j * kw, w = kw * .56, y = yK - 3 + (dn ? 4 * k : 0), b = yK + kh * .57 + (dn ? 4 * k : 0); Art.paper(c, [[x - w / 2, y], [x + w / 2, y], [x + w / 2 - 1, b], [x, b + 3 * k], [x - w / 2 + 2, b]], dn ? '#5b3a97' : '#2b1352', { grain: .8, shadow: dn ? null : [3 * k, 5 * k, 'rgba(40,14,80,.26)'] }); Art.marker(c, [[x - w * .28, y + 10 * k], [x - w * .26, b - kh * .1]], clamp(4 * k, 2, 6), 'rgba(255,255,255,.2)', { seed: j, step: 14 }); }
  /* 떨어지는 색종이 한 장 */
  noteArt(e) {
    const k = this.k, w = Math.min(this.lw2(e.k) * .78, 124 * k), pps = (this.yK - this.top) / this.lead, H = e.drum != null ? w * .8 : clamp(e.D * pps - 7 * k, Math.min(48 * k, this.kw * .8), 900), id = `${e.k}|${Math.round(H)}`; if (this.spr[id]) return this.spr[id]; const m = 8 * k, col = this.col(e), r = rng(e.k * 5 + 3), q = () => (r() - .5) * 5 * k;
    const im = layer(w + m * 2, H + m * 2, c => { c.translate(m, m); if (e.drum != null) { Art.sticker(c, Art.oval(w / 2, H / 2, w * .46, H * .48, 13, 4, .02), Art.oval(w / 2 - 2, H / 2 + 2, w * .46, H * .48, 12, 6, .03), col, '#fff', 5 * k, { seed: 3 }); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${w * .34}px Jua, sans-serif`; c.fillText(e.drum ? '짝' : '쿵', w / 2, H / 2 + 2 * k); return; } const P = [[q(), q()], [w / 2, q() * .6], [w + q(), q()], [w + q() * .5, H / 2], [w + q(), H + q() * .4], [w / 2, H], [q(), H + q() * .4], [q() * .5, H / 2]]; Art.trace(c, P.map(p => [w / 2 + (p[0] - w / 2) * (1 + 9 * k / w), H / 2 + (p[1] - H / 2) * (1 + 9 * k / H)])); c.fillStyle = '#fff'; c.fill(); Art.paper(c, P, col, { grain: .8 }); c.setLineDash([7 * k, 6 * k]); c.lineWidth = 2.4 * k; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.8)'; Art.trace(c, P.map(p => [w / 2 + (p[0] - w / 2) * (1 - 13 * k / w), H / 2 + (p[1] - H / 2) * (1 - 13 * k / H)])); c.stroke(); c.setLineDash([]); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; const fs = clamp(w * .42, 15, 40 * App.u * .9); c.font = `${Math.min(fs, H * .7)}px Jua, sans-serif`; c.fillText(WNAME[(this.a + e.k) % 7], w / 2, H - Math.min(H / 2, fs * .85)); }); return this.spr[id] = { im, w: w + m * 2, h: H + m * 2, H, m };
  }
  cell(e) { const pg = this.pageAt(e.q.t), P = this.song.pages[pg], [x, y, w, h] = this.pp, X = t => x + 12 + clamp((t - P.t) / P.dur) * (w - 24), nx = this.T[e.i + 1]; return [X(e.q.t), y + h + (this.short ? 4 : 7 * this.k) + e.rd * this.rh, Math.max(X(e.q.t) + 6, nx && this.pageAt(nx.t) === pg ? X(nx.t) : X(P.t + P.dur))]; }
  /* 보면대 종이: 한 번 그려 두고 쓴다 */
  sheet(i) {
    if (this.pimg[i]) return this.pimg[i]; const [, , w, h] = this.pp, P = this.song.pages[i], k = this.k; return this.pimg[i] = layer(w + 8, h + 8, c => {
      c.translate(4, 4); Art.paper(c, [[0, 3], [w * .5, 0], [w - 1, 4], [w, h - 2], [w * .5, h], [2, h - 3]], '#fffdf6', { grain: .6, shadow: [0, 3] }); c.strokeStyle = 'rgba(77,33,125,.13)'; c.lineWidth = 1.4; for (let q = 1; q < 6; q++) { c.beginPath(); c.moveTo(8, h * q / 6); c.lineTo(w - 8, h * q / 6); c.stroke(); } for (let q = 1; q < 4; q++) { c.beginPath(); c.moveTo(12 + (w - 24) * q / 4, 6); c.lineTo(12 + (w - 24) * q / 4, h - 6); c.stroke(); }
      const [px, py] = this.pp; for (const s of P.S) { const Q = s.p.map(p => { const q = this.spot(i, p[0], p[1]); return [q[0] - px, q[1] - py]; }); if (s.dot || Q.length < 2) { c.beginPath(); c.arc(Q[0][0], Q[0][1], this.lwP * (s.boom ? 1.1 : .72), 0, TAU); c.fillStyle = FR[s.f].color; c.fill(); } else ink(c, Q, FR[s.f].color, this.lwP * .8, { shadow: 0 }); }
      if (P.who) P.who.forEach((id, q) => { const kid = Save.kid(id); if (kid) markArt(c, kid, 12 + (w - 24) * q / 4 + 15 * k, 15 * k, 24 * k); });
    });
  }
  frame(c, dt) {
    const { W, H, k } = this, t = App.t; c.drawImage(this.bg, 0, 0, W, H); if (!this.song || this.phase === 'pick') return; if (this.phase === 'play') this.tick(dt);
    const s = this.song, play = this.phase === 'play', st = play ? clamp(this.now * this.sp, 0, this.R * s.dur - .001) % s.dur : 0, pg = this.phase === 'end' ? s.pages.length - 1 : this.pageAt(st), [px, py, pw, ph] = this.pp; if (pg !== this.page) { this.pold = this.page; this.page = pg; this.pt = t; play && Snd.fx('page'); }
    this.pals(c, play); const f = this.pt ? clamp((t - this.pt) / .45) : 1; if (f < 1) { c.save(); c.beginPath(); c.rect(px - 6, py - 6, pw + 12, ph + 12); c.clip(); c.drawImage(this.sheet(this.pold), px - 4 - ease.io(f) * pw, py - 4, pw + 8, ph + 8); c.drawImage(this.sheet(pg), px - 4 + (1 - ease.io(f)) * pw, py - 4, pw + 8, ph + 8); c.restore(); } else c.drawImage(this.sheet(pg), px - 4, py - 4, pw + 8, ph + 8);
    const kid = Save.kid(s.by); if (kid) tagArt(c, kid, px + pw + (this.port ? 4 : 10 * k), py + (this.short ? 5 : 10 * k), clamp(27 * k, 18, 44 * App.u), { right: 1 });
    this.scarf(c, pg); if (play && this.now > 0) { const u = clamp((st - s.pages[pg].t) / s.pages[pg].dur), tr = this.trk[pg] || (this.trk[pg] = Score.track(s.pages[pg].S)), [x, y] = this.spot(pg, u, tr.at(u)); c.setLineDash([6 * k, 6 * k]); c.lineWidth = 2.6 * k; c.strokeStyle = 'rgba(77,33,125,.4)'; c.beginPath(); c.moveTo(x, py + 5); c.lineTo(x, py + ph - 5); c.stroke(); c.setLineDash([]); Art.glow(c, x, y, 26 * k, '#ffd23f', .8); Art.star(c, x, y, 11 * k, '#ffd23f', t * 2, 2); }
    if (play) this.falls(c); this.board(c, play);
    for (const q of this.fly) { const a = clamp((t - q.t) / .5), e = ease.io(a), x = lerp(q.x0, q.x1, e), y = lerp(q.y0, q.y1, e) - Math.sin(a * Math.PI) * 40 * k, z = lerp(30, 12, e) * k; Art.paper(c, Art.move([[-1, -.8], [1, -.7], [.9, .8], [-.9, .7]], x, y, z, a * 5), q.col, { grain: .4 }); if (a >= 1) q.e.sewn = 1; } this.fly = this.fly.filter(q => t - q.t < .5);
    c.textAlign = 'center'; c.textBaseline = 'middle'; for (const w of this.words) { const a = (t - w.t) / .7; if (a > 1) continue; const z = ease.back(clamp(a * 4)), fs = 34 * k * z; c.globalAlpha = a > .6 ? (1 - a) / .4 : 1; c.font = `${fs}px Jua, sans-serif`; c.lineWidth = fs * .22; c.lineJoin = 'round'; c.strokeStyle = '#2b1352'; const y = w.y - a * 34 * k; c.strokeText(w.s, w.x, y); c.fillStyle = w.c; c.fillText(w.s, w.x, y); } c.globalAlpha = 1;
    if (this.cheer && t - this.cheer.t < 1.3) { const a = (t - this.cheer.t) / 1.3, fs = (this.port ? 30 : 34) * k * ease.back(clamp(a * 5)), X = this.port ? W * .5 : (px + pw + W) / 2 + 6 * k; c.globalAlpha = a > .7 ? (1 - a) / .3 : 1; c.font = `${fs}px Jua, sans-serif`; c.lineWidth = fs * .2; c.lineJoin = 'round'; c.strokeStyle = '#2b1352'; const y = this.port ? this.lid + 26 * k : py + (this.short ? 8 : 6) * k; c.strokeText(this.cheer.s, X, y); c.fillStyle = '#ffd23f'; c.fillText(this.cheer.s, X, y); c.globalAlpha = 1; } c.textBaseline = 'alphabetic';
  }
  /* 피아노 위에서 춤추는 친구들 */
  pals(c, play) {
    const t = App.t, k = this.k, [px, , pw] = this.pp, F = FR[this.song.f], j = this.jump ? clamp((t - this.jump) / .3) : 1, up = Math.sin(j * Math.PI) * 16 * k * (j < 1 ? 1 : 0), bob = Math.abs(Math.sin(t * 2.4)) * 4 * k, hh = Math.min(px * (this.port ? 1.12 : .92), (this.lid - App.sa[0]) * (this.port ? .56 : .62)); if (hh < 40) return; const sing = j < 1 ? .4 + .6 * (1 - j) : Voice.mouth(F.id, t) || undefined;
    Rig.draw(c, F.id, px * .5 - (this.port ? 2 : 6 * k), this.lid + 3, hh, { up: up + bob, mouth: sing, wave: play ? t * 5 : Math.sin(t) * .5, tilt: Math.sin(t * 3) * .04 * (play ? 1 : .3), blink: Math.sin(t * .9) > .985 ? 1 : 0 });
    if (this.port) return; const o = F.id === 'onion' ? 'tomato' : 'onion', x = px + pw + (this.W - px - pw) * .5 + 6 * k; Rig.draw(c, o, x, this.lid + 3, hh * .94, { up: Math.abs(Math.sin(t * 2.4 + 1)) * 5 * k + (this.chain >= 8 ? Math.abs(Math.sin(t * 9)) * 14 * k : 0), wave: play ? t * 4 : Math.sin(t + 1) * .5, mouth: this.chain >= 8 ? .8 : Voice.mouth(o, t) || undefined, blink: Math.sin(t * .8 + 2) > .985 ? 1 : 0 });
  }
  scarf(c, pg) {
    const k = this.k, [px, py, pw, ph] = this.pp, y0 = py + ph + (this.short ? 4 : 7 * k); Art.trace(c, [[px + 8, y0 - 2], [px + pw - 8, y0 - 2], [px + pw - 8, y0 + this.R * this.rh + 2], [px + 8, y0 + this.R * this.rh + 2]]); c.fillStyle = 'rgba(60,24,10,.34)'; c.fill(); if (this.phase !== 'play' && this.phase !== 'end') { this.T.forEach((q, i) => { if (this.pageAt(q.t) !== pg) return; for (let rd = 0; rd < this.R; rd++) { const [a, y, b] = this.cell({ q, i, rd }); c.fillStyle = rgba(PCOL(Staff.step(q.r)), .32); c.fillRect(a + 1, y + 1, b - a - 2, this.rh - 2); } }); return; }
    for (const e of this.E) { if (this.pageAt(e.q.t) !== pg) continue; const [a, y, b] = this.cell(e), z = e.sewn ? 1 : 0; c.fillStyle = z ? this.col(e) : e.hit < 0 ? '#e9e1f7' : 'rgba(255,255,255,.16)'; c.fillRect(a + 1, y + 1, b - a - 2, this.rh - 2); if (z || e.hit < 0) { c.strokeStyle = z ? 'rgba(255,255,255,.75)' : 'rgba(77,33,125,.4)'; c.lineWidth = Math.max(1, 1.3 * k); c.setLineDash([3, 3]); c.strokeRect(a + 3, y + 2.5, Math.max(1, b - a - 6), this.rh - 5); c.setLineDash([]); } }
    if (this.duo) for (const b of this.B) { const q = (b.T * this.sp) % this.song.dur, P = this.song.pages[pg]; if (q < P.t || q >= P.t + P.dur) continue; c.beginPath(); c.arc(px + 12 + (q - P.t) / P.dur * (pw - 24) + 5 * k, y0 + this.R * this.rh + 5 * k, (b.hit > 0 ? 4.4 : 2.6) * k, 0, TAU); c.fillStyle = b.hit > 0 ? this.col(b) : 'rgba(255,255,255,.3)'; c.fill(); }
  }
  falls(c) {
    const { top, yK, k, lead } = this, pps = (yK - top) / lead, t = App.t; c.save(); c.beginPath(); c.rect(0, this.lid + 3 * k, this.W, yK - this.lid - 13 * k); c.clip();
    for (const L of this.duo ? [this.E, this.B] : [this.E]) for (const e of L) {
      const d = e.T - this.now; if (d > lead + .55) break; if (e.hit > 0 && !(e.D > .75 && d > -e.D && e.drum == null) || d < -1.2 - e.D) continue; const A = this.noteArt(e), x = this.lx(e.k); let y = yK - 13 * k - d * pps;
      if (d > lead - .02) { if (e.drum != null) continue; const a = clamp(1 - (d - lead) / .55), q = this.spot(this.pageAt(e.q.t), (e.q.t - this.song.pages[this.pageAt(e.q.t)].t + .1) / 8, e.q.r), z = lerp(.16, .62, ease.io(a)); if (this.pageAt(e.q.t) !== this.page) continue; const X = lerp(q[0], x, ease.io(a)), Y = lerp(q[1], top, a * a) - Math.sin(a * Math.PI) * 12 * k; c.restore(); c.globalAlpha = Math.min(1, a * 4); Art.paper(c, Art.move([[-1, -.8], [1, -.7], [.9, .8], [-.9, .7]], X, Y, 34 * k * z * 1.6, a * 3), this.col(e), { grain: .4 }); c.globalAlpha = 1; c.save(); c.beginPath(); c.rect(0, this.lid + 3 * k, this.W, yK - this.lid - 13 * k); c.clip(); continue; }
      if (e.hit > 0) { const left = clamp((e.T + e.D - this.now) / e.D), hh = A.h * left; if (hh < 8) continue; c.globalAlpha = .9; c.drawImage(A.im, 0, 0, A.im.width, A.im.height * left, x - A.w / 2, yK - 13 * k - hh, A.w, hh); c.globalAlpha = 1; if ([...this.fg.values()].some(q => q.k === e.k) && Math.random() < .35) Fx.burst(x, yK - 12 * k, 'star', 1, { s: .26, v: 90 }); continue; }
      if (e.hit < 0) c.globalAlpha = clamp(1 + (d + this.win[1]) * 1.6, 0, .45); else if (this.manual && this.E[this.nx] === e && d < .02) y -= Math.abs(Math.sin((t - this.idle) * 5)) * 7 * k; { const z = ease.out(clamp((lead - d) / .3)) * .5 + .5; c.drawImage(A.im, x - A.w * z / 2, y - A.h * z + A.m * z, A.w * z, A.h * z); } c.globalAlpha = 1;
    } c.restore();
  }
  /* 건반과 북 */
  board(c, play) {
    const { W, H, k, yK, kh } = this, t = App.t; c.drawImage(this.white, 0, 0, W, H); let nx = null; if (play && !this.auto) { nx = this.manual ? this.E[this.nx] : this.E.find(e => !e.hit); if (nx && !this.manual && nx.T - this.now > .75) nx = null; if (nx && this.manual && nx.T - this.now > 1.2) nx = null; }
    for (const [q, end] of this.kd) { if (end < t) { this.kd.delete(q); continue; } if (q >= 0 && q < this.n) this.keyArt(c, q, 1); }
    if (nx) { const x = nx.k * this.kw, a = this.manual ? 1 : clamp(1 - (nx.T - this.now) / .75), p = .5 + .5 * Math.sin(t * 7); c.globalAlpha = a; Art.trace(c, [[x + 5, yK + 4], [x + this.kw - 5, yK + 4], [x + this.kw - 6, yK + kh - 13 * k], [x + 6, yK + kh - 13 * k]]); c.fillStyle = rgba('#ffd23f', .16 + .12 * p); c.fill(); c.lineWidth = (5 + 2 * p) * k; c.strokeStyle = '#ffc42e'; c.lineJoin = 'round'; c.stroke(); c.globalAlpha = 1; }
    c.drawImage(this.black, 0, 0, W, H); for (const q of this.kd.keys()) if (q < 0) this.blackArt(c, -q, 1);
    if (play) for (let i = 0; i < this.n; i++) if (this.kd.has(i)) { c.fillStyle = rgba(PCOL(this.a + i), .2); c.fillRect(i * this.kw + 2, this.top, this.kw - 4, yK - this.top - 15 * k); }
    if (this.duo) this.pads.forEach(([im, x, y, s], q) => { const dn = [...this.fg.values()].some(v => v.k === this.n + q), z = dn ? .94 : 1, nb = play && this.B.find(b => !b.hit && b.drum === q); if (nb && nb.T - this.now < .5) { c.globalAlpha = clamp(1 - (nb.T - this.now) / .5); c.lineWidth = 6 * k; c.strokeStyle = '#ffd23f'; c.beginPath(); c.arc(x + s / 2, y + s * .52, s * .52, 0, TAU); c.stroke(); c.globalAlpha = 1; } c.drawImage(im, x + s * (1 - z) / 2, y + s * (1 - z) / 2 + (dn ? 4 * k : 0), s * z, s * z); });
    if (this.manual && nx && t - this.idle > 3.2 && nx.T - this.now < .05) this.hand(c, (nx.k + .5) * this.kw, yK + kh * .66, Math.max(0, Math.sin(t * 5)));
  }
}

/* 완성 그림: 목도리를 두른 친구와 색깔 악보 */
function scarfPoster(c, W, H, o) {
  sky(c, W, H, ['#1d1147', '#4a2f96', '#9a7ad6']); const r = rng(23); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${.25 + r() * .6})`; c.beginPath(); c.arc(r() * W, r() * H * .78, 1.6 + r() * 4, 0, TAU); c.fill(); } Art.moon(c, W * .86, H * .15, 54); Art.hill(c, ridge(W, H * .63, 18, 20, 5), H, '#cfc3ee', { grain: .5 }); Art.hill(c, ridge(W, H * .68, 10, 20, 9), H, '#f3eefc', { line: '#a99bdc', w: 6, grain: .5 });
  const F = FR[o.f], cols = o.cells.map(q => q[2] ? q[0] : '#f1ecfa'); Rig.draw(c, F.id, W * .5, H * .69, H * (F.id === 'carrot' ? .5 : .46), { mouth: .8, wave: .8, front: g => scarfOn(g, F.id, cols) });
  Art.paper(c, [[W * .08, H * .045], [W * .74, H * .035], [W * .75, H * .125], [W * .07, H * .13]], '#fff', { shadow: [0, 8] }); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK; fitText(c, o.title, W * .41, H * .085, 46, W * .6, 22);
  /* 친 순서대로 이어 붙인 색깔 악보. 두 줄까지 */
  const n = o.cells.length, per = n > 22 ? Math.ceil(n / Math.ceil(n / 22)) : n, rows = Math.ceil(n / per), cw = (W - 100) / per, ch = Math.min(rows > 2 ? 40 : 62, 150 / rows); o.cells.forEach(([col, nm, hit], i) => { const x = 50 + (i % per) * cw, y = H * .755 + Math.floor(i / per) * (ch + 8); Art.paper(c, [[x + 1, y + 2], [x + cw - 2, y], [x + cw - 1, y + ch], [x + 2, y + ch + 1]], hit ? col : '#e6def5', { grain: .6 }); if (cw > 20) { c.fillStyle = hit ? '#fff' : '#9a8cc0'; c.font = `${Math.min(ch * .5, cw * .62)}px Jua, sans-serif`; c.fillText(nm, x + cw / 2, y + ch * .53); } });
  logo(c, W * .055, H * .895, 38, 0); c.textAlign = 'right'; c.fillStyle = INK; c.font = '26px Jua, sans-serif'; c.fillText(stamp(), W * .95, H * .925); c.fillText('뮤지토리키즈', W * .95, H * .957); if (o.names.length) { c.fillStyle = '#6a3aa0'; c.font = '30px Jua, sans-serif'; c.fillText(o.names.join(', '), W * .95, H * .888, W * .5); } c.textBaseline = 'alphabetic';
}

/* 디지털 피아노 연결(Web MIDI). 쓸 수 없는 곳에서는 단추가 보이지 않는다 */
const Midi = {
  acc: null, on: null, can: !!navigator.requestMIDIAccess && !(window.claude && window.claude.use),
  async connect() {
    try { this.acc = await navigator.requestMIDIAccess(); } catch (e) { this.can = false; toast('이 기기에서는 피아노를 연결할 수 없어요'); return false; }
    const wire = () => { let n = 0; for (const i of this.acc.inputs.values()) { n++; i.onmidimessage = e => { const [s, m, v] = e.data, k = s & 0xf0; if (k === 0x90 && v > 0) this.on && this.on.midi(m, true); else if (k === 0x80 || k === 0x90) this.on && this.on.midi(m, false); }; } return n; };
    this.acc.onstatechange = wire; toast(wire() ? '피아노를 연결했어요. 건반을 눌러 보세요' : '피아노를 케이블로 꽂은 뒤 전원을 켜 주세요'); return true;
  },
};
