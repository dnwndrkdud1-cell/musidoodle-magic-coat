/* 화면, 저장, 목소리, 반짝이: 모든 장면이 함께 쓰는 바탕 */
const isWork = w => !!w && typeof w === 'object' && Array.isArray(w.notes) && w.notes.every(Array.isArray) && Array.isArray(w.strokes) && w.strokes.length > 0 && w.strokes.every(s => s && Array.isArray(s.p) && s.p.length > 0 && s.p.every(Array.isArray));
/* 저장: 모두 이 기기의 브라우저 안에만 남는다. 아이마다 자기 코트(done)를 가진다 */
const Save = {
  key: 'musidoodle-coat-1',
  fresh: () => ({ v: 2, level: 'easy', voice: true, seen: false, who: null, kids: [], guest: { id: null, name: '', f: 3, done: {}, piano: {} }, album: [], log: [], piano: {} }),
  d: null,
  load() {
    this.d = this.fresh(); const d = this.d, T = this.key + '-t'; let raw = null, v = null; try { this.raw = raw = localStorage.getItem(this.key); localStorage.setItem(T, '1'); localStorage.removeItem(T); } catch (e) { this.off = !/quota/i.test(e.name + e.message); }
    try { v = JSON.parse(raw || 'null'); } catch (e) { try { localStorage.setItem(this.key + '-bad', raw); } catch (x) { } } if (!v || typeof v !== 'object') return;
    const obj = q => q && typeof q === 'object' && !Array.isArray(q) ? q : {}, list = q => Array.isArray(q) ? q.filter(e => e && typeof e === 'object') : [], own = q => ({ done: Object.fromEntries(Object.entries(obj(q.done)).filter(e => isWork(e[1])).map(([id, w]) => { if (w.first && !isWork(w.first)) delete w.first; return [id, w]; })), piano: Object.fromEntries(Object.entries(obj(q.piano)).filter(e => e[1] && e[1].n)) });
    if (v.level === 'full') d.level = 'full'; if (v.voice === false) d.voice = false; d.seen = !!v.seen; d.piano = obj(v.piano);
    d.kids = list(v.kids).filter(k => typeof k.id === 'string' && typeof k.name === 'string').map(k => ({ ...k, f: FR[k.f] ? k.f : 3, mark: Array.isArray(k.mark) && k.mark.every(Array.isArray) ? k.mark : null, ...own(k) }));
    d.album = list(v.album).filter(w => typeof w.id === 'string' && isWork(w)); d.log = list(v.log).filter(e => typeof e.kind === 'string' && e.at > 0);
    Object.assign(d.guest, own(v.guest ? obj(v.guest) : { done: v.done }));      // done만 있으면 처음 판에서 그린 작품
    d.who = this.kid(v.who) ? v.who : null;
  },
  save() {
    const s = JSON.stringify(this.d); try { localStorage.setItem(this.key, s); this.raw = s; this.full = false; return true; }
    catch (e) { const q = /quota/i.test(e.name + e.message); if (!q) this.off = true; if (!this.full && q) toast('저장 공간이 꽉 찼어요. 선생님 방에서 우리 반 파일로 옮겨 주세요'); this.full = true; return false; }
  },
  /* 창을 여러 개 열어 두었을 때: 다른 창에서 저장한 것이 있으면 먼저 읽어 온다. 오래 열어 둔 창이 새 작품을 덮어쓰지 않게.
     이 창에서 입고 있던 코트는 그대로 두고, 쓰고 있던 이름표 객체도 새것으로 바꾸지 않고 내용만 채운다 */
  sync() {
    let r = null; try { r = localStorage.getItem(this.key); } catch (e) { } if (!r || r === this.raw) return false; try { if (typeof JSON.parse(r).v !== 'number') return false; } catch (e) { return false; }
    const d = this.d, who = d.who, g = d.guest, old = new Map(d.kids.map(k => [k.id, k])); this.load(); const n = this.d;
    n.kids = n.kids.map(k => old.has(k.id) ? Object.assign(old.get(k.id), k) : k); n.guest = Object.assign(g, n.guest); this.d = Object.assign(d, n); d.who = this.kid(who) ? who : null; return true;
  },
  kid(id) { return id ? this.d.kids.find(k => k.id === id) || null : null; },
  get me() { return this.kid(this.d.who) || this.d.guest; },
  name(id) { const k = this.kid(id); return k ? k.name : ''; },
  /* 작품이 있는 사람 모두. 이름표 없이 그린 작품은 맨 뒤 */
  people() { const g = this.d.guest; return [...this.d.kids, ...(Object.keys(g.done).length || this.d.album.some(w => !this.kid(w.by)) ? [g] : [])]; },
  /* 겹치지 않는 이름: 하준이 이미 있으면 하준2 */
  nick(name, me) { const U = new Set(this.d.kids.filter(k => k !== me).map(k => k.name)); let q = name; for (let i = 2; U.has(q); i++) q = cut(name, 8 - String(i).length) + i; return q; },
  /* 이름표 없이 그린 것을 모두 이 아이에게 */
  adopt(k) { const d = this.d, g = d.guest; for (const K of CHAPTERS) if (g.done[K.id]) giveScene(k, K, g.done[K.id]); k.piano = { ...g.piano, ...k.piano }; for (const w of d.album) if (w.kind === 'free' && !this.kid(w.by)) w.by = k.id; for (const q of d.log) if (q.kind !== 'relay' && !this.kid(q.by)) q.by = k.id; g.done = {}; g.piano = {}; this.save(); },
  addKid(o) { const k = { id: uid('k'), name: o.name, f: o.f, mark: o.mark || null, at: Date.now(), done: {}, piano: {} }; this.d.kids.push(k); return k; },
  dropKid(id) { const d = this.d; d.kids = d.kids.filter(k => k.id !== id); d.album = d.album.filter(w => w.by !== id); for (const w of d.album) if (w.who) w.who = w.who.map(q => q === id ? null : q); d.log = d.log.filter(q => q.by !== id); if (d.who === id) d.who = null; this.save(); },
  wipe() { const { level, voice } = this.d; this.d = { ...this.fresh(), level, voice, seen: true }; this.save(); },
  log(kind, more = {}) { this.d.log.push({ kind, at: Date.now(), by: this.me.id, ...more }); if (this.d.log.length > 3000) this.d.log.splice(0, this.d.log.length - 3000); this.save(); },
};
/* 글을 못 읽는 아이를 위한 읽어 주기 (기기에 들어 있는 한국어 목소리) */
const Voice = {
  v: null, on: false, busy: false, P: { tomato: 1.15, carrot: 1.45, potato: .8, onion: 1.3, garlic: 1.2 },
  init() { const S = window.speechSynthesis; if (!S) return; const pick = () => { const L = S.getVoices().filter(v => /^ko/i.test(v.lang)); this.v = L.find(v => /yuna|유나|google|heami|sora/i.test(v.name)) || L[0] || null; document.documentElement.classList.toggle('no-voice', !this.v); }; pick(); try { S.addEventListener('voiceschanged', pick); } catch (e) { S.onvoiceschanged = pick; } document.documentElement.classList.toggle('no-voice', !this.v); },
  unlock() { if (this.ok || !this.v) return; this.ok = 1; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) { } },
  say(text, who, force) { const S = window.speechSynthesis, cut = S && (S.speaking || S.pending); this.stop(); const dur = clamp(text.length * .105, 1.1, 7); this.until = performance.now() + dur * 1000; this.who = who; if (!this.v || (!Save.d.voice && !force)) return; try { const u = new SpeechSynthesisUtterance(text); u.voice = this.v; u.lang = 'ko-KR'; u.rate = .96; u.pitch = this.P[who] || 1; this.until = Infinity; u.onend = u.onerror = () => { if (this.cur === u) this.until = 0; }; this.cur = u; const go = () => { if (this.cur === u) try { S.speak(u); } catch (e) { } }; cut ? setTimeout(go, 70) : go(); setTimeout(() => { if (this.cur === u && this.until === Infinity) this.until = performance.now() + 800; }, dur * 1000 + 3500); } catch (e) { this.until = 0; } },
  stop() { this.until = 0; this.cur = null; try { const S = window.speechSynthesis; if (S && (S.speaking || S.pending)) S.cancel(); } catch (e) { } },
  mouth(who, t) { return performance.now() < this.until && this.who === who ? .25 + .75 * Math.abs(Math.sin(t * 11) * Math.sin(t * 4.7 + 1)) : 0; },
};
/* 반짝이와 종잇조각 */
const Fx = {
  a: [], cache: {},
  sprite(kind, col) { const id = kind + col; if (this.cache[id]) return this.cache[id]; const k = document.createElement('canvas'); k.width = k.height = 64; const c = k.getContext('2d'); c.translate(32, 32); if (kind === 'star') Art.star(c, 0, 0, 24, col, 0, 3); else if (kind === 'note') Art.note(c, -6, 16, .85, col); else if (kind === 'petal') Art.paper(c, Art.oval(0, 0, 15, 9, 7, 2), col); else if (kind === 'feather') { Art.paper(c, [[-20, 6], [-4, -7], [22, -3], [4, 7]], col); } else if (kind === 'heart') { Art.paper(c, [[0, 20], [-20, 0], [-18, -14], [-8, -18], [0, -9], [8, -18], [18, -14], [20, 0]], col); } else Art.paper(c, [[-12, -7], [11, -10], [13, 6], [-10, 9]], col); return this.cache[id] = k; },
  burst(x, y, kind, n = 6, o = {}) { if (reduced()) n = Math.min(n, 2); const cols = o.cols || ['#ffd23f', '#ff6b4a', '#4db3f0', '#5cc16f', '#ff9fc0']; for (let i = 0; i < n; i++) { const a = o.up ? -Math.PI / 2 + (Math.random() - .5) * 1.6 : Math.random() * TAU, v = (o.v || 170) * App.u * (.45 + Math.random() * .8); this.a.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.lift || 40), g: o.g ?? 260, r: Math.random() * TAU, w: (Math.random() - .5) * 7, s: (o.s || .5) * App.u * (.7 + Math.random() * .6), l: 0, L: (o.life || .9) * (.7 + Math.random() * .6), im: this.sprite(kind, cols[Math.floor(Math.random() * cols.length)]) }); } if (this.a.length > 260) this.a.splice(0, this.a.length - 260); },
  rain(W, n = 60) { if (reduced()) n = 14; const cols = FR.map(f => f.color).concat('#ffd23f', '#ff9fc0'); for (let i = 0; i < n; i++) this.a.push({ x: Math.random() * W, y: -20 - Math.random() * 260, vx: (Math.random() - .5) * 60, vy: 90 + Math.random() * 120, g: 26, r: Math.random() * TAU, w: (Math.random() - .5) * 8, s: (.3 + Math.random() * .3) * App.u, l: 0, L: 4.6, im: this.sprite(Math.random() < .25 ? 'note' : 'bit', cols[i % cols.length]) }); },
  draw(c, dt) { this.a = this.a.filter(p => (p.l += dt) < p.L); for (const p of this.a) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.w * dt; const q = p.l / p.L, s = p.s * 64 * (q < .12 ? q / .12 : 1); c.save(); c.globalAlpha = q > .7 ? (1 - q) / .3 : 1; c.translate(p.x, p.y); c.rotate(p.r); c.drawImage(p.im, -s / 2, -s / 2, s, s); c.restore(); } },
};
const App = {
  dpr: 1, u: 1, W: 0, H: 0, t: 0, mode: null, last: 0, slow: 0,
  init() {
    this.cv = $('#cv'); this.c = this.cv.getContext('2d'); this.ui = $('#ui'); fitSheets(this.ui); this.resize(); let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => this.resize(), 90); });
    const cv = this.cv, ev = (n, f) => cv.addEventListener(n, f, { passive: false });
    ev('pointerdown', e => { e.preventDefault(); if (e.button > 0) return; Snd.init(); try { cv.setPointerCapture(e.pointerId); } catch (x) { } this.mode?.down?.(e.clientX, e.clientY, e.pointerId, e); });
    ev('pointermove', e => { const L = e.getCoalescedEvents ? e.getCoalescedEvents() : null; if (L && L.length) for (const q of L) this.mode?.move?.(q.clientX, q.clientY, e.pointerId, q); else this.mode?.move?.(e.clientX, e.clientY, e.pointerId, e); });
    for (const n of ['pointerup', 'pointercancel']) ev(n, e => { if (Snd.ctx && Snd.ctx.state !== 'running') Snd.init();      /* 손가락은 뗄 때 비로소 소리가 허락되는 기기가 있다 */ this.mode?.up?.(e.clientX, e.clientY, e.pointerId, e); }); ev('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
    addEventListener('keydown', e => { if (e.code === 'Escape') { const b = $$('.card [data-x=close], .card [data-g=no]').pop(); if (b) return b.click(); } if (e.repeat && e.code !== 'Space') return; this.mode?.key?.(e, true); }); addEventListener('keyup', e => this.mode?.key?.(e, false));
    document.addEventListener('visibilitychange', () => { if (document.hidden) { Voice.stop(); this.mode?.hide?.(); Snd.ctx && Snd.ctx.suspend && Snd.ctx.suspend(); } else { if (Snd.ctx) Snd.ctx.resume(); this.fresh(); } });
    addEventListener('storage', e => { if (e.key === Save.key) this.fresh(); }); addEventListener('pageshow', () => this.fresh());
    requestAnimationFrame(n => { this.last = n; this.loop(n); });
  },
  resize() { const W = innerWidth, H = innerHeight, el = document.activeElement; if (!W || !H) return; if (el && /INPUT|TEXTAREA/.test(el.tagName) && W === this.W) { el.addEventListener('blur', () => setTimeout(() => this.resize(), 250), { once: true }); return; } if (this.mode && W === this.W && H === this.H && this.dpr0 === window.devicePixelRatio && !this.force) return; this.force = 0; this.dpr0 = window.devicePixelRatio; this.dpr = Math.min(this.slow ? 1.25 : 2, window.devicePixelRatio || 1); if (W * H * this.dpr * this.dpr > 5.2e6) this.dpr = Math.sqrt(5.2e6 / (W * H)); this.W = W; this.H = H; this.u = clamp(Math.min(W / 1400, H / 800), 1, 2.4); document.documentElement.style.setProperty('--u', this.u.toFixed(3)); this.cv.width = Math.round(W * this.dpr); this.cv.height = Math.round(H * this.dpr); const s = getComputedStyle(document.documentElement); this.sa = ['--st', '--sr', '--sb', '--sl'].map(v => parseFloat(s.getPropertyValue(v)) || 0); if (this.mode) { drop(this.mode); this.mode.resize?.(); } },
  loop(n) {
    const dt = Math.min(.05, (n - this.last) / 1000); this.last = n; this.t += dt; const c = this.c; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); try { this.mode?.frame(c, dt); Fx.draw(c, dt); this.after?.(); } catch (e) { if (!this.err) { this.err = e; console.error(e); } }
    if (dt > .034) { this.lag = (this.lag || 0) + 1; if (this.lag > 90 && !this.slow) { this.slow = 1; this.force = 1; this.resize(); } } else this.lag = Math.max(0, (this.lag || 0) - .5); requestAnimationFrame(m => this.loop(m));
  },
  /* 다른 창에서 바뀐 것이 있으면, 쉬고 있는 화면만 다시 그린다 */
  fresh() { if (Save.sync()) this.stale = 1; if (this.stale && !document.hidden) { this.stale = 0; this.mode?.renew?.(); } },
  set(m) { const old = this.mode; Voice.stop(); old?.leave?.(); this.ui.replaceChildren(); if (old) { drop(old); drop(old.scene); } this.mode = m; m.enter?.(); },
  /* 색종이 한 장이 화면을 쓸고 지나가며 장면을 바꾼다 */
  go(make, col = '#4d217d') { if (this.busy) return; this.busy = true; const w = $('#wipe'); w.style.setProperty('--c', col); w.className = 'in'; Snd.fx('page'); setTimeout(() => { try { this.set(make()); } catch (e) { console.error(e); try { this.set(new Home()); } catch (x) { console.error(x); } } requestAnimationFrame(() => requestAnimationFrame(() => { w.className = 'out'; setTimeout(() => { w.className = ''; this.busy = false; }, reduced() ? 60 : 430); })); }, reduced() ? 60 : 420); },
};
/* 카드 창: 떠 있는 동안 뒤 화면은 눌리지 않는다. Esc로 닫는다 */
function modal(C) { const S = [...App.ui.children].map(e => [e, e.inert]); S.forEach(q => { q[0].inert = true; }); App.ui.append(C); const off = C.remove.bind(C); C.remove = () => { S.forEach(q => { q[0].inert = q[1]; }); off(); }; return C; }
/* 창이 화면보다 길면 그만큼 줄여 단추까지 한눈에 보이게 한다. 그래도 넘치면 창 안에서 민다 */
function fitSheets(U) {
  if (!window.ResizeObserver) return; const go = s => { const C = s.parentElement; if (!C) return; const g = getComputedStyle(C), room = C.clientHeight - parseFloat(g.paddingTop) - parseFloat(g.paddingBottom), n = s.scrollHeight, k = clamp(room / n, .72, 1), on = k < .995; s.style.scale = on ? k.toFixed(3) : ''; s.style.marginBlock = on ? `${(-n * (1 - k) / 2).toFixed(1)}px` : ''; };
  const ro = new ResizeObserver(L => L.forEach(e => { const s = e.target.matches('.sheet') ? e.target : $('.sheet', e.target); s && go(s); })); new MutationObserver(M => M.forEach(m => m.addedNodes.forEach(e => { if (e.nodeType === 1 && e.matches('.card, .prd') && $('.sheet', e)) { ro.observe(e); ro.observe($('.sheet', e)); go($('.sheet', e)); } }))).observe(U, { childList: true });
}
/* 화면 안내 아이콘: 둥근 마커 선 */
const ic = (p, f) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${f ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const IC = {
  back: ic('<path d="M15 4.5 7 12l8 7.5"/>'), next: ic('<path d="M9 4.5 17 12l-8 7.5"/>'), home: ic('<path d="M3.5 11.5 12 4l8.5 7.5"/><path d="M6 10.5V20h12v-9.5"/>'), undo: ic('<path d="M8 5 3.5 9.5 8 14"/><path d="M4 9.5h9.5a5.5 5.5 0 0 1 0 11H9"/>'), redo: ic('<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M7 2.5v4.2H2.9"/>'),
  play: ic('<path d="M7.5 4.6v14.8L19.5 12z"/>', 1), stop: ic('<rect x="6" y="6" width="12" height="12" rx="2"/>', 1), ear: ic('<path d="M4 9.5v5h3.5L13 19V5L7.5 9.5z"/><path d="M16.5 9a4.2 4.2 0 0 1 0 6"/><path d="M19 6.5a8 8 0 0 1 0 11"/>'), mute: ic('<path d="M4 9.5v5h3.5L13 19V5L7.5 9.5z"/><path d="m16.5 9.5 5 5m0-5-5 5"/>'),
  say: ic('<path d="M4 5.5h16v10.5h-8.5L7 20v-4H4z"/><path d="M8.5 9.5v2.5M12 8.5v4.5M15.5 9.5v2.5"/>'), full: ic('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  tag: ic('<path d="M4 12.5V5h7.5l8.5 8.5-7.5 7.5z"/><circle cx="8.3" cy="9.3" r="1.2"/>'), piano: ic('<rect x="3.5" y="5" width="17" height="14.5" rx="2"/><path d="M9.2 12.5v7M14.8 12.5v7M7.5 5v7.5h3.4V5M13.1 5v7.5h3.4V5"/>'), hand: ic('<path d="M8 12.5V6a1.6 1.6 0 0 1 3.2 0v5M11.2 10.5V5a1.6 1.6 0 0 1 3.2 0v6M14.4 11V7a1.6 1.6 0 0 1 3.2 0v7.5c0 3.5-2 5.5-5.2 5.5-2.7 0-4.2-1-5.5-3.300L4.5 13c-.6-1.200.9-2.3 1.9-1.300L8 13.5"/>'), sound: ic('<path d="M4 14v-4M8 17V7M12 20V4M16 17V7M20 14v-4"/>'),
  help: ic('<path d="M8.6 9a3.5 3.5 0 1 1 5 3.2c-1.1.6-1.6 1.2-1.6 2.3"/><path d="M12 18.6v.1"/>'), pen: ic('<path d="m4 20 1.2-4.6L16 4.6a2 2 0 0 1 2.9 0l.5.5a2 2 0 0 1 0 2.9L8.6 18.8z"/><path d="m14 6.6 3.4 3.4"/>'), erase: ic('<path d="m9 19-5.2-5.2a1.8 1.8 0 0 1 0-2.6l6.9-6.9a1.8 1.8 0 0 1 2.6 0l5 5a1.8 1.8 0 0 1 0 2.6L11.4 19z"/><path d="M9 19h11M8.2 8.4l7.4 7.4"/>'), trash: ic('<path d="M4 6.5h16M9 6.5V4h6v2.5M6 6.5l1 13.5h10l1-13.5"/>'),
  book: ic('<path d="M12 6.5C10 5 7 4.6 3.5 5v13.5c3.5-.4 6.5 0 8.5 1.5 2-1.5 5-1.9 8.5-1.5V5C17 4.6 14 5 12 6.5z"/><path d="M12 6.5V20"/>'), people: ic('<circle cx="8.5" cy="8" r="3.3"/><path d="M2.5 19.5c.4-4 2.7-6 6-6s5.6 2 6 6"/><path d="M15.5 5.2a3.3 3.3 0 0 1 0 5.8M17.5 14c2.3.7 3.7 2.5 4 5.5"/>'), star: ic('<path d="m12 3.5 2.6 5.5 6 .8-4.4 4.2 1.1 6L12 17.1 6.7 20l1.1-6-4.4-4.2 6-.8z"/>'), check: ic('<path d="m4.5 12.5 5 5 10-11"/>'), save: ic('<path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5"/><path d="M4.5 19.5h15"/>'), cap: ic('<path d="M2.5 9.5 12 5l9.5 4.5L12 14z"/><path d="M6.5 11.5V16c2 2.2 9 2.2 11 0v-4.5M21.5 9.5V15"/>'), film: ic('<rect x="3.5" y="6" width="12" height="12" rx="2.5"/><path d="m15.5 10.5 5-3v9l-5-3z"/>'), note: ic('<path d="M9 17.5V5.5l10-2v12"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/>'), repeat: ic('<path d="M18.5 4v16M14.5 4v16"/><circle cx="9" cy="9.3" r="1.1"/><circle cx="9" cy="14.7" r="1.1"/>'), close: ic('<path d="m6 6 12 12M18 6 6 18"/>'),
};
