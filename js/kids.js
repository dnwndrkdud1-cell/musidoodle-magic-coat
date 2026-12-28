/* 우리 반: 이름표와 옷걸이. 등록한 이름은 이 기기의 브라우저에만 남는다 */

/* 이름표의 동그란 표시. 아이가 직접 그린 표시가 있으면 그것을, 없으면 고른 친구 얼굴을 쓴다 */
function markArt(c, kid, x, y, s) {
  const F = FR[kid.f ?? 3], ring = Art.oval(x, y, s * .47, s * .46, 14, 5, .02);
  Art.paper(c, Art.oval(x - s * .01, y + s * .015, s * .47, s * .46, 11, 8, .04), kid.id ? F.soft : '#ece7f8', { grain: .5 });
  if (kid.mark && kid.mark.length) markLines(c, kid.mark, F.color, x - s / 2, y - s / 2, s);
  else if (kid.id) {
    c.save(); Art.trace(c, Art.spline(ring, true, 5)); c.clip();
    const q = { tomato: [.98, .56], carrot: [1.42, .52], potato: [1.02, .5], onion: [1.12, .52], garlic: [1.12, .5] }[F.id], H = s * .86 * q[0];
    Rig.draw(c, F.id, x, y + H * .5, H, { shadow: 0 }); c.restore();
  } else { c.fillStyle = '#8a78b8'; c.font = `${s * .5}px Jua, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', x, y + s * .03); c.textBaseline = 'alphabetic'; }
  Art.marker(c, ring, Math.max(1.6, s * .05), kid.id ? F.color : '#a48fd6', { closed: true, seed: 6, lap: .02 });
}
/* 표시의 획: [[x, y, x, y, …], …], 0~100 */
function markLines(c, M, col, x, y, s) {
  c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col; c.lineWidth = s * .075; const X = v => x + v / 100 * s, Y = v => y + v / 100 * s;
  for (const p of M) {
    c.beginPath(); c.moveTo(X(p[0]), Y(p[1])); if (p.length < 4) c.lineTo(X(p[0]) + .1, Y(p[1]));
    for (let i = 2; i < p.length; i += 2) { const nx = p[i + 2] ?? p[i], ny = p[i + 3] ?? p[i + 1]; c.quadraticCurveTo(X(p[i]), Y(p[i + 1]), X((p[i] + nx) / 2), Y((p[i + 1] + ny) / 2)); }
    c.stroke();
  }
}
/* 화면에 붙이는 작은 이름표 */
function tagEl(kid, size = 34) {
  const F = FR[kid.f ?? 3], e = h(`<span class="nt" style="--c:${kid.id ? F.color : '#a48fd6'}"><i></i><b></b></span>`);
  $('i', e).append(CANV(size, size, c => markArt(c, kid, size / 2, size / 2, size * .96))); $('b', e).textContent = kid.id ? kid.name : '이름표 없음'; return e;
}
/* 캔버스에 그리는 이름표. (x, y)는 왼쪽 가운데. 너비를 돌려준다 */
function tagArt(c, kid, x, y, s, o = {}) {
  c.font = `${s * .62}px Jua, sans-serif`; const name = kid.id ? kid.name : '이름표 없음', w = s * 1.25 + c.measureText(name).width + s * .45, x0 = o.right ? x - w : o.mid ? x - w / 2 : x;
  Art.paper(c, [[x0, y - s * .56], [x0 + w * .5, y - s * .6], [x0 + w, y - s * .53], [x0 + w - s * .05, y + s * .57], [x0 + w * .45, y + s * .61], [x0 + s * .04, y + s * .55]], o.bg || '#fff', { grain: .4, shadow: o.shadow === 0 ? null : [0, s * .08] });
  markArt(c, kid, x0 + s * .62, y, s * .86); c.fillStyle = INK; c.font = `${s * .62}px Jua, sans-serif`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(name, x0 + s * 1.2, y + s * .05); c.textBaseline = 'alphabetic'; return w;
}

/* 이름표 고르기 창: 이어 그리기와 피아노 둘이 치기에서 함께 쓴다 */
function pickKid(o) {
  const C = h(`<section class="card pick" role="dialog" aria-modal="true"><div class="sheet small"><h2>${o.title}</h2><div class="names"></div><div class="foot"><button class="b" data-g="no">${o.none || '이름표 없이'}</button></div></div></section>`), end = id => { C.remove(); o.done(id); };
  for (const k of Save.d.kids) { const b = h(`<button class="nameb" aria-pressed="${k.id === o.cur}"></button>`); b.append(tagEl(k, 44)); if (o.did && o.did.has(k.id)) b.append(h(`<em>${IC.check}</em>`)); b.onclick = () => { Snd.init(); Snd.fx('pop', 5 + (k.f || 0) * 2); end(k.id); }; $('.names', C).append(b); }
  $('[data-g=no]', C).onclick = () => { Snd.fx('tap'); end(null); }; modal(C);
}

/* 둘 가운데 하나를 고르는 창 */
function askTwo(o) {
  const C = h(`<section class="card pick" role="dialog" aria-modal="true"><div class="sheet small onek"><div class="turn"></div><h2></h2><p class="lead"></p><div class="acts"><button class="b main" data-g="yes">${IC.check}<span></span></button><button class="b" data-g="no"><span></span></button></div></div></section>`);
  $('h2', C).textContent = o.title; $('.lead', C).textContent = o.lead; $('.turn', C).append(o.art); [['yes', 'yay'], ['no', 'tap']].forEach(([g, s]) => { const b = $(`[data-g=${g}]`, C); $('span', b).textContent = o[g]; b.onclick = () => { Snd.init(); Snd.fx(s); C.remove(); o.done(g === 'yes'); }; }); modal(C); Voice.say(o.title, 'onion');
}

/* 어른 확인: 아이가 실수로 들어와 작품을 지우지 않게 */
function adult(next) {
  if (App.adult) return next(); const C = h('<section class="card pick" role="dialog" aria-modal="true"><div class="sheet small"><p class="lead">선생님과 부모님만 들어와요</p><h2></h2><div class="sums"></div><div class="foot"><button class="b" data-g="no">돌아가기</button></div></div></section>');
  const ask = () => {
    const a = 3 + Math.floor(Math.random() * 6), b = 6 + Math.floor(Math.random() * 4), S = new Set([a * b]); while (S.size < 4) S.add(a * b + [-b, b, -a, a, 1, -1, 10, -10][Math.floor(Math.random() * 8)]);
    $('h2', C).textContent = `${a} 곱하기 ${b}는?`; $('.sums', C).replaceChildren(...[...S].sort((x, y) => x - y).map(v => { const q = h(`<button class="b">${v}</button>`); q.onclick = () => { if (v === a * b) { App.adult = 1; Snd.fx('blip', 9); C.remove(); next(); } else { Snd.fx('no'); C.firstElementChild.classList.remove('shake'); void C.offsetWidth; C.firstElementChild.classList.add('shake'); ask(); } }; return q; }));
  };
  ask(); $('[data-g=no]', C).onclick = () => { Snd.fx('tap'); C.remove(); }; modal(C);
}

/* 옷걸이에 걸린 코트 한 벌 */
function hangArt(c, w, H, works, o = {}) {
  const s = Math.min(w / 556, (H - 46) / 372), X = w / 2 - 250 * s, Y = 44 - 146 * s, M = P => P.map(p => [X + p[0] * s, Y + p[1] * s]);
  Art.paper(c, Art.oval(w / 2 - 4 * s, 24, 13, 11, 9, 3), '#f0b978', { shadow: [0, 3] }); Art.marker(c, Art.oval(w / 2 - 4 * s, 24, 13, 11, 10, 3), 2.6, '#8a4a1c', { closed: true, seed: 4 });
  Art.marker(c, M([[232, 80], [236, 120], [226, 160]]), 3.4, o.line || '#4d217d', { seed: 2 });
  if (o.empty) { const L = M([[84, 196], [150, 176], [226, 158], [300, 154], [364, 158], [410, 236], [446, 350], [486, 474], [318, 480], [120, 482], [6, 480], [28, 356], [52, 262]]); c.setLineDash([9, 8]); c.lineWidth = 3.4; c.lineCap = 'round'; c.strokeStyle = 'rgba(77,33,125,.42)'; Art.trace(c, L); c.fillStyle = 'rgba(255,255,255,.42)'; c.fill(); c.stroke(); c.setLineDash([]); c.strokeStyle = INK; c.lineWidth = 6; const [a, b] = M([[236, 350]])[0]; c.beginPath(); c.moveTo(a - 14, b); c.lineTo(a + 14, b); c.moveTo(a, b - 14); c.lineTo(a, b + 14); c.stroke(); return; }
  Art.paper(c, M([[84, 196], [150, 170], [226, 154], [300, 150], [364, 158], [306, 240], [265, 294], [206, 246], [150, 216]]), '#8a6cc4', { grain: .6 });
  c.save(); c.translate(X, Y); c.scale(s, s); Quilt.coat(c, works, {}); c.restore();
}

/* 우리 반 옷걸이: 내 코트를 고르면 내가 그린 노래가 따라온다 */
class Rack extends Stage {
  constructor(o = {}) { super(); this.o = o; }
  resize() {
    this.geo(0, 9); const { W, H, k } = this;
    this.bg = layer(W, H, c => { c.fillStyle = '#cfe9dd'; c.fillRect(0, 0, W, H); Art.paper(c, [[0, 0], [W, 0], [W, H], [0, H]], '#cfe9dd', { grain: .7 }); const r = rng(14); for (let i = 0; i < W * H / 26000; i++) { const x = r() * W, y = r() * H, s = (.55 + r() * .4) * k; r() < .5 ? Art.star(c, x, y, 11 * s, '#e2f4ea', r() * 2, i) : Art.paper(c, Art.oval(x, y, 7 * s, 7 * s, 8, i + 1), '#bfe0d1', { grain: 0 }); } });
    if (this.view === 'list') this.rails();
  }
  enter() { this.resize(); this.o.make ? this.make(null) : this.list(); }
  leave() { Voice.stop(); }
  renew() { if (this.view === 'list' && !$('.card')) this.list(1); }
  frame(c) { c.drawImage(this.bg, 0, 0, this.W, this.H); }
  rails() { const G = $('.hooks'); if (!G) return; const w = Math.max(200, G.clientWidth), H = this.rowH; G.style.backgroundImage = `url(${CANV(w, H, c => { Art.paper(c, [[2, 8], [w * .4, 5], [w - 3, 9], [w - 2, 39], [w * .55, 42], [3, 38]], '#dd9f5c', { grain: .9, shadow: [0, 6] }); Art.marker(c, [[4, 38], [w * .5, 42], [w - 4, 39]], 3.6, '#a8662c', { seed: 3, step: 26 }); for (let i = 1; i < 4; i++) Art.marker(c, [[w * i * .22, 18], [w * i * .22 + 60, 17]], 2, 'rgba(168,102,44,.5)', { seed: i, step: 14 }); }).toDataURL()})`; G.style.backgroundSize = `100% ${H}px`; }
  list(mute) {
    this.view = 'list'; const D = Save.d, sm = this.W < 520; this.rowH = sm ? 218 : 256; App.ui.replaceChildren(h(`<div class="page rack"><header><button class="r" data-g="home" aria-label="코트로 돌아가기">${IC.home}</button><h1>우리 반 옷걸이</h1></header><p class="lead3">${D.kids.length ? '내 코트를 눌러 입어요' : '이름표를 만들면 누가 그린 노래인지 알 수 있어요'}</p><div class="hooks" style="--rh:${this.rowH}px"></div></div>`)); const G = $('.hooks'), cw = sm ? 150 : 176, ch = sm ? 146 : 172;
    const cell = (cls, works, label, on, o) => { const w = h(`<div class="hookw"><button class="hook ${cls}"></button></div>`), b = $('.hook', w); b.append(CANV(cw, ch, c => hangArt(c, cw, ch, works, o))); b.append(label); b.onclick = on; G.append(w); return w; };
    for (const k of D.kids) { const n = CHAPTERS.filter(K => k.done[K.id]).length, w = cell(k.id === D.who ? 'on' : '', CHAPTERS.map(K => k.done[K.id]), tagEl(k, 34), () => this.wear(k)); $('.hook', w).setAttribute('aria-label', `${k.name}의 코트. 조각 ${n}개`); if (k.id === D.who) { const e = h(`<button class="r mini" aria-label="${esc(k.name)}의 이름표 고치기">${IC.pen}</button>`); e.onclick = () => { Snd.init(); Snd.fx('tap'); this.make(k); }; w.append(e); } }
    cell('add', [], h('<b class="ad">새 이름표</b>'), () => { Snd.init(); Snd.fx('blip', 8); this.make(null); }, { empty: 1 });
    if (D.kids.length) { const g = D.guest; cell(D.who ? '' : 'on', CHAPTERS.map(K => g.done[K.id]), h('<b class="ad">이름표 없이</b>'), () => { Snd.init(); D.who = null; Save.save(); Snd.fx('tap'); App.go(() => new Home(), '#4d217d'); }); }
    $('[data-g=home]').onclick = () => App.go(() => new Home(), '#4d217d'); this.rails(); mute || Voice.say(D.kids.length ? '내 코트를 눌러 입어요' : '이름표를 만들어 볼까요?', 'onion');
  }
  wear(k) { Snd.init(); Save.d.who = k.id; Save.save(); Snd.fx('yay'); App.go(() => new Home({ hello: 1 }), FR[k.f].color); }

  /* 이름표 만들기, 고치기 */
  make(kid) {
    this.view = 'make'; const D = Save.d, no = `${D.kids.length + 1}번 친구`, st = { f: kid ? kid.f : D.kids.length % 5, mark: kid && kid.mark ? kid.mark.map(p => p.slice()) : [] };
    App.ui.replaceChildren(h(`<section class="card clear mk"><form class="sheet tagmk" autocomplete="off"><h2>${kid ? '이름표 고치기' : '이름표 만들기'}</h2><div class="mkg"><div class="mkp"><canvas aria-label="내 표시를 그리는 곳"></canvas><button type="button" class="chip" data-g="wipe">${IC.erase}<span>지우기</span></button></div><div class="mkf"><label for="tag-name">이름이나 별명</label><input id="tag-name" type="text" maxlength="8" enterkeyhint="done" autocapitalize="off" spellcheck="false" placeholder="${no}"><p>좋아하는 친구</p><div class="pal big" role="group" aria-label="좋아하는 친구 고르기"></div></div></div><p class="mkn">${Save.off ? '이 브라우저에는 저장되지 않아 창을 닫으면 사라져요.' : '이름은 이 기기에만 저장돼요. 별명이나 번호도 좋아요.'}</p><div class="foot"><button type="button" class="b" data-g="no">돌아가기</button><button class="b main" data-g="ok">${IC.check}<span>다 됐어요</span></button></div></form></section>`));
    const F = $('.tagmk'), inp = $('#tag-name'), cv = $('.mkp canvas'), S = 220; if (kid) inp.value = kid.name;
    const paint = () => { const d = 2; if (cv.width !== S * d) cv.width = cv.height = S * d; const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, S, S); markArt(c, { id: 1, f: st.f, mark: st.mark.length ? st.mark : null }, S / 2, S / 2, S * .98); if (!st.mark.length) { Art.paper(c, [[24, 158], [196, 154], [198, 192], [22, 196]], 'rgba(255,255,255,.94)', { grain: .3 }); c.fillStyle = INK; c.textAlign = 'center'; c.font = '21px Jua, sans-serif'; c.fillText('내 표시를 그려요', S / 2, 183); } $('[data-g=wipe]').disabled = !st.mark.length; };
    FR.forEach((f, i) => { const b = h(`<button type="button" class="face" aria-pressed="${i === st.f}" style="--c:${f.color}" aria-label="${f.name}"></button>`); b.append(faceCanvas(f.id, 92)); b.onclick = () => { st.f = i; Snd.init(); Snd.note(Snd.G, f.id, 60, Snd.now(), .4, .6); $$('.mkf .face').forEach((q, j) => q.setAttribute('aria-pressed', j === i)); paint(); }; $('.mkf .pal').append(b); });
    let cur = null, pid = null; const at = e => { const r = cv.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width * 100, 4, 96), clamp((e.clientY - r.top) / r.height * 100, 4, 96)].map(v => Math.round(v)); };
    cv.addEventListener('pointerdown', e => { e.preventDefault(); inp.blur(); if (pid != null || st.mark.length > 24) return; pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (x) { } Snd.init(); cur = at(e); st.mark.push(cur); paint(); });
    cv.addEventListener('pointermove', e => { if (e.pointerId !== pid || cur.length > 240) return; const p = at(e), n = cur.length; if (Math.hypot(p[0] - cur[n - 2], p[1] - cur[n - 1]) < 2.4) return; cur.push(p[0], p[1]); if (n % 12 === 0) Snd.note(Snd.G, FR[st.f].id, rowMidi(clamp(Math.round((100 - p[1]) / 8) + 2, 0, 14)), Snd.now(), .18, .3); paint(); });
    for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (e.pointerId === pid) pid = null; });
    $('[data-g=wipe]').onclick = () => { st.mark = []; Snd.fx('page'); paint(); }; inp.addEventListener('blur', () => { try { scrollTo(0, 0); } catch (e) { } });
    $('[data-g=no]').onclick = () => { Snd.init(); Snd.fx('tap'); this.o.make ? App.go(() => new Home(), '#4d217d') : this.list(); };
    F.onsubmit = e => {
      e.preventDefault(); if (App.busy || $('.pick')) return; inp.blur(); Snd.init(); const name = cut(inp.value.replace(/\s+/g, ' ').trim(), 8).trim() || (kid ? kid.name : no), mark = st.mark.length ? st.mark : null, nick = Save.nick(name, kid);
      if (kid) { Object.assign(kid, { name: nick, f: st.f, mark }); Save.save(); Snd.fx('yay'); this.list(); if (nick !== name) toast(`같은 이름이 있어 ${nick}${/[360]$/.test(nick) ? '으로' : '로'} 적었어요`); return; }
      /* 이름표 없이 그리다가 이름표를 만들면, 그리던 코트를 가져갈지 묻는다 */
      const born = v => { const k = Save.addKid({ name: v, f: st.f, mark }), g = D.guest; if (D.who || !(Object.keys(g.done).length || D.album.some(w => w.kind === 'free' && !Save.kid(w.by)))) return this.wear(k); askTwo({ title: `이 코트, ${josa(k.name, '이', '가')} 그렸나요?`, lead: '이름표 없이 그린 작품이 있어요', art: CANV(190, 172, c => hangArt(c, 190, 172, CHAPTERS.map(K => g.done[K.id]))), yes: '네, 내 코트예요', no: '아니요, 새 코트로 할래요', done: ok => { ok && Save.adopt(k); this.wear(k); } }); };
      const same = D.kids.find(k => k.name === name); if (!same) return born(name);
      askTwo({ title: `${name} 이름표가 벌써 있어요`, lead: '같은 친구라면 그 코트를 입어요', art: CANV(96, 96, c => markArt(c, same, 48, 48, 94)), yes: '그 코트 입기', no: `‘${nick}’ 이름표 새로 만들기`, done: ok => ok ? this.wear(same) : born(nick) });
    };
    paint(); document.fonts && document.fonts.ready.then(paint); Voice.say('이름을 쓰고, 내 표시를 그려요', 'onion');
  }
}
