/* 작품을 파일로: 그림, 소리, 작품 모음 한 장, 수업 기록표, 우리 반 파일. 모두 이 기기 안에서 만든다 */
const clean = s => String(s || '').replace(/[^\p{L}\p{N} _-]/gu, '').replace(/\s+/g, ' ').trim() || '작품';
const fileName = w => clean(`${Save.name(w.by)} ${w.title}`);

/* ── 소리 ── */
const workStyle = w => w.kind === 'relay' ? 'tutti' : w.mood || (w.K && w.K.style) || null;
/* 가락과 반주를 한 줄로 늘어놓은 것. 듣기, 소리 저장에서 함께 쓴다 */
function workEvents(w, bus, vel = .8) {
  const N = Score.read(w), st = workStyle(w), ev = N.map(n => ({ t: n.t, fn: (t, l, g) => { sing(g, n, t, n.d, vel * Score.lilt(n.t), w.kind === 'scene' ? 0 : (n.f - 2) * .15); if (n.boom) Band.boom(g, t, vel); } }));
  return ev.concat(st ? Band.events(st, workPlan(w, st, N), bus, w.kind === 'relay' ? .75 : .6) : []).sort((a, b) => a.t - b.t);
}
function workPlan(w, st, N = Score.read(w)) { const b = N.find(n => n.boom); return Band.plan(st, N.filter(n => n !== b), (w.bars || 4) * 2, { boom: b ? b.t : null }); }

const LAMESRC = document.currentScript && document.currentScript.src ? new URL('lame.min.js', document.currentScript.src).href : '';
function loadLame() { return window.lamejs && lamejs.Mp3Encoder ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = LAMESRC; s.onload = () => ok(); s.onerror = () => no(new Error('lame')); document.head.append(s); }); }
/* 소리를 실제 시간보다 빨리 그려 내 mp3로 담는다 */
async function workMp3(w) {
  await Promise.all([loadLame(), Snd.Bank.load()]); const sr = 44100, dur = (w.bars || 4) * 2, st = workStyle(w), sec = dur + 3.6, c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, Math.ceil(sr * sec), sr), g = Snd.graph(c), b = Snd.bus(g, .7);
  for (const e of workEvents(w, b)) e.fn(e.t + .2, 0, g); if (st) Band.close(g, st, dur + .2);
  const buf = await c.startRendering(), n = buf.length; let pk = .01; for (const k of [0, 1]) for (const v of buf.getChannelData(k)) if (v > pk) pk = v; else if (-v > pk) pk = -v; const up = Math.min(1.7, .92 / pk), pcm = k => { const d = buf.getChannelData(k), o = new Int16Array(n); for (let i = 0; i < n; i++) o[i] = clamp(d[i] * up, -1, 1) * 32767 * (i > n - 26000 ? (n - i) / 26000 : 1); return o; };
  const L = pcm(0), R = pcm(1), enc = new lamejs.Mp3Encoder(2, sr, 160), out = []; for (let i = 0, k = 0; i < n; i += 1152, k++) { const q = enc.encodeBuffer(L.subarray(i, i + 1152), R.subarray(i, i + 1152)); if (q.length) out.push(new Uint8Array(q)); if (k % 160 === 159) await wait(0); }
  const q = enc.flush(); if (q.length) out.push(new Uint8Array(q)); return new Blob(out, { type: 'audio/mpeg' });
}

/* ── 그림 한 장 ── */
/* 저장하려고 따로 그린 큰 그림을 파일로 바꾸고, 다 쓴 그림판은 바로 비운다 */
const toFile = (k, fn) => k.toBlob(q => { k.width = k.height = 1; fn(q); }, 'image/png');
function fitText(c, s, x, y, fs, max, min = 18) { c.font = `${fs}px Jua, sans-serif`; while (c.measureText(s).width > max && fs > min) c.font = `${fs -= 2}px Jua, sans-serif`; c.fillText(s, x, y); return c.measureText(s).width; }
function workPng(w) {
  const k = document.createElement('canvas'), kid = Save.kid(w.by); k.width = 1200; k.height = 860; const c = k.getContext('2d'); Art.paper(c, [[0, 0], [1200, 0], [1200, 860], [0, 860]], '#ffd36a');
  Quilt.patch(c, [[60, 70], [600, 56], [1140, 66], [1146, 640], [600, 654], [54, 646]], w, { f: w.f, px: .05, py: .14, ph: .7, lw: 22, k: 2.2, shadow: [0, 14] });
  c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = INK; fitText(c, w.title, 66, 728, 58, 760, 26); let x = 66; if (kid) x += tagArt(c, kid, 66, 798, 46) + 22; c.textBaseline = 'middle'; c.font = '32px Jua, sans-serif'; c.fillStyle = '#7a4a12'; c.textAlign = 'left';
  const who = (w.who || []).map(q => Save.name(q)).filter(Boolean); c.fillText(new Date(w.at).toLocaleDateString('ko-KR') + (who.length ? `  ${who.slice(0, 8).join(', ')}${who.length > 8 ? ' 외' : ''}` : ''), x, 800, 850 - x); logo(c, 900, 690, 54, 0); return k;
}

/* 작품 모음: 한 아이의 노래를 A4 한 장에. 학부모께 드리는 성장 기록 */
function portfolio(p) {
  const W = 1654, H = 2339, k = document.createElement('canvas'); k.width = W; k.height = H; const c = k.getContext('2d'), works = CHAPTERS.map(K => p.done[K.id]), T = 610;
  Art.paper(c, [[0, 0], [W, 0], [W, H], [0, H]], '#f4effc', { grain: .6 }); c.save(); c.beginPath(); c.rect(0, 0, W, T); c.clip(); sky(c, W, T, ['#2a1059', '#5b2ba2', '#8f55cb']); const r = rng(31); for (let i = 0; i < 50; i++) { const x = r() * W, y = r() * T * .8; if (r() < .22) Art.star(c, x, y, 7 + r() * 9, '#ffd23f', r() * 3, i + 1); else { c.fillStyle = `rgba(255,240,190,${.3 + r() * .6})`; c.beginPath(); c.arc(x, y, 2 + r() * 3, 0, TAU); c.fill(); } } Art.moon(c, 930, 130, 62); Art.hill(c, ridge(W, T - 70, 18, 20, 9), T + 60, '#4a2289', { line: '#6a3aa0', w: 8, grain: .6 }); c.restore();
  Rig.draw(c, 'onion', 1330, T - 26, 560, { mouth: .7, front: g => Quilt.coat(g, works, {}) }); logo(c, 70, 52, 62, 0);
  if (p.id) markArt(c, p, 160, 330, 190); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; fitText(c, p.id ? `${p.name}의` : '내가 지은', p.id ? 280 : 76, 292, 84, 640, 40); fitText(c, '매직코트', p.id ? 280 : 76, 384, 84, 640, 40);
  const dates = works.filter(Boolean).map(w => w.at).concat(works.map(w => w && w.first && w.first.at).filter(Boolean), Save.d.album.filter(w => w.by === p.id).map(w => w.at)).sort((a, b) => a - b), D = t => new Date(t).toLocaleDateString('ko-KR'); c.font = '34px Jua, sans-serif'; c.fillStyle = '#ffd95e'; if (dates.length) c.fillText(D(dates[0]) === D(dates[dates.length - 1]) ? D(dates[0]) : `${D(dates[0])} ~ ${D(dates[dates.length - 1])}`, p.id ? 284 : 80, 468);
  const cw = 730, ch = 330, gx = 74, X = i => 70 + (i % 2) * (cw + gx), Y = i => T + 56 + Math.floor(i / 2) * (ch + 92);
  CHAPTERS.forEach((K, i) => {
    const x = X(i), y = Y(i), w = works[i], a = w && w.first && new Date(w.first.at).toDateString() !== new Date(w.at).toDateString() ? w.first : null, l = a ? x + 262 : x, m = (l + x + cw) / 2, P = [[l, y + 5], [m, y], [x + cw, y + 6], [x + cw - 3, y + ch - 62], [m, y + ch - 56], [l + 4, y + ch - 60]], H0 = w && HEARTS.find(q => q.id === w.heart); Quilt.patch(c, P, w || null, { f: K.f, px: .06, py: .16, ph: .66, lw: 14, k: 1.7, blank: '#ebe5f7', shadow: w ? [0, 9] : null });
    c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = INK; c.font = '38px Jua, sans-serif'; c.fillText(K.name, x + 4, y + ch - 14); const nx = x + 4 + c.measureText(K.name).width + 18; c.font = '26px Jua, sans-serif'; c.fillStyle = '#7a5aa6'; c.fillText(w ? (K.piece ? K.piece[1] : `${(K.moods.find(m => m.id === w.mood) || { name: '' }).name} 화음`) : '다음에 함께 그려요', nx, y + ch - 11, cw - (nx - x) - (H0 ? 190 : 10));
    /* 다른 날 처음 그린 그림은 작은 사진으로 나란히 둔다 */
    if (a) { c.save(); c.translate(x - 2, y + 56); c.rotate(-.035); Art.paper(c, [[0, 2], [236, 0], [238, 170], [2, 172]], '#fff', { grain: .3, shadow: [0, 7] }); Quilt.patch(c, [[12, 12], [118, 11], [224, 12], [224, 126], [118, 127], [12, 126]], a, { f: K.f, px: .07, py: .16, ph: .66, lw: 6, k: .8 }); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '23px Jua, sans-serif'; c.fillText(`처음, ${DAY(a.at)}`, 118, 150, 210); c.restore(); }
    if (H0) { c.save(); c.translate(x + cw - 168, y + ch - 42); heartFace(c, 52, H0.id); c.restore(); c.font = '26px Jua, sans-serif'; c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(H0.name, x + cw - 112, y + ch - 11, 116); }
  });
  { const x = X(5), y = Y(5), L = Save.d.log.filter(q => q.by === p.id || q.with === p.id || (q.who || []).includes(p.id)), n = (a, b) => [a, b]; Art.paper(c, [[x, y + 4], [x + cw, y], [x + cw - 4, y + ch - 20], [x + 3, y + ch - 14]], '#4d217d', { grain: .6 }); const R = [n('그린 장면', `${works.filter(Boolean).length}개`), n('피아노로 친 노래', `${Object.keys(p.piano || {}).length}곡`), n('친구와 이어 그리기', `${L.filter(q => q.kind === 'relay').length}번`), n('음악회', `${L.filter(q => q.kind === 'concert').length}번`)]; R.forEach(([a, b], i) => { const yy = y + 58 + i * 64; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#e2d3fa'; c.font = '34px Jua, sans-serif'; c.fillText(a, x + 44, yy); c.textAlign = 'right'; c.fillStyle = '#ffd95e'; c.font = '42px Jua, sans-serif'; c.fillText(b, x + cw - 44, yy); }); }
  const more = Save.d.album.filter(w => p.id ? w.by === p.id || (w.who || []).includes(p.id) : !Save.kid(w.by) && w.kind === 'free').slice(0, 4), y0 = Y(6) + 6; c.textAlign = 'left'; c.textBaseline = 'middle';
  if (more.length) { c.fillStyle = INK; c.font = '38px Jua, sans-serif'; c.fillText('그 밖의 작품', 74, y0 + 8); const w2 = (W - 140 - 3 * 26) / 4; more.forEach((w, i) => { const x = 70 + i * (w2 + 26), y = y0 + 44; Quilt.patch(c, [[x, y + 3], [x + w2 * .5, y], [x + w2, y + 4], [x + w2 - 2, y + 190], [x + w2 * .5, y + 194], [x + 3, y + 189]], w, { f: w.f, px: .07, py: .16, ph: .66, lw: 8, k: 1.2, shadow: [0, 6] }); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#6a4a9a'; c.font = '25px Jua, sans-serif'; c.fillText(w.title, x + 3, y + 222, w2); }); }
  c.textBaseline = 'middle'; c.fillStyle = '#7a5aa6'; c.font = '28px Jua, sans-serif'; c.textAlign = 'left'; c.fillText('그림을 그리면 노래가 되고, 노래가 모이면 코트가 돼요', 74, H - 62); c.textAlign = 'right'; c.fillText(`뮤지토리키즈  ${stamp()}`, W - 74, H - 62); return k;
}

/* ── 수업 기록표(CSV, 엑셀에서 열림) ── */
function classCsv() {
  const q = v => { let s = String(v ?? ''); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }, rows = [['날짜', '시각', '이름', '활동', '내용', '고른 마음', '난이도']], N = { scene: '장면', free: '자유 그리기', relay: '이어 그리기', concert: '음악회', piano: '피아노' };
  for (const e of Save.d.log) { const d = new Date(e.at), h0 = HEARTS.find(k => k.id === e.heart); rows.push([d.toLocaleDateString('sv-SE'), d.toTimeString().slice(0, 5), LOGWHO(e) || '이름표 없음', N[e.kind] || e.kind, e.kind === 'piano' ? `${e.song || ''}, ${e.all}번 가운데 ${e.hit}번` : (LOGS[e.kind] || (() => ''))(e), h0 ? h0.name : '', e.level ? (e.level === 'full' ? '초등' : '유치원') : '']); }
  return '\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n');
}

/* ── 작품의 주인 ── */
/* 같은 장면이 이미 있으면 최근 그림을 코트에 두고 예전 그림은 작품집에 남긴다. 똑같은 그림이면 false */
function giveScene(to, K, w) {
  const a = to.done[K.id], A = Save.d.album, has = q => A.some(z => z.by === to.id && z.at === q.at); if (!a) { to.done[K.id] = w; return true; } if (a.at === w.at || has(w)) return false;
  const [n, o] = w.at > a.at ? [w, a] : [a, w]; if (!has(o)) A.push({ ...firstOf(o), id: uid('w'), kind: 'free', by: to.id, title: `${K.name}, 다른 날 그림` });
  to.done[K.id] = { ...n, first: [n.first, o.first, firstOf(o)].filter(Boolean).sort((x, y) => x.at - y.at)[0] }; return true;
}
/* 다른 친구 코트를 입은 채 그렸거나 이름표 없이 그린 작품을 제 주인에게 옮긴다 */
function giveWork(w, id) {
  const D = Save.d, to = Save.kid(id), from = Save.kid(w.by) || D.guest; if (!to || to === from) return false; const s = w.kind === 'scene' ? 's:' + w.K.id : 'w:' + w.id;
  if (w.kind === 'scene') { const q = from.done[w.K.id]; if (!q) return false; delete from.done[w.K.id]; giveScene(to, w.K, q); } else { const q = D.album.find(a => a.id === w.id); if (!q) return false; q.by = id; }
  if (from.piano[s]) { to.piano[s] = to.piano[s] || from.piano[s]; delete from.piano[s]; } for (const e of D.log) if ((Save.kid(e.by) || D.guest) === from && (w.kind === 'scene' ? e.kind === 'scene' && e.id === w.K.id : e.kind === 'free' && e.title === w.title)) e.by = id; Save.save(); return true;
}

/* ── 우리 반 파일: 다른 기기의 작품과 합치기 ── */
const classFile = () => { const { kids, guest, album, log } = Save.d; return JSON.stringify({ app: 'musidoodle-coat', v: 2, at: Date.now(), kids, guest, album, log }); };
function mergeFile(o) {
  if (!o || o.app !== 'musidoodle-coat' || !Array.isArray(o.kids)) throw new Error('not ours');
  /* 밖에서 온 파일이니 모양을 하나하나 확인하고 받는다 */
  const D = Save.d, r = { kids: 0, works: 0 }, num = (v, a, b) => clamp(Number.isFinite(+v) ? +v : a, a, b), int = (v, a, b) => Math.round(num(v, a, b)), text = (v, n) => typeof v === 'string' ? cut(v.replace(/[\u0000-\u001f]/g, ' '), n) : '', key = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : null, arr = (v, n) => Array.isArray(v) ? v.slice(0, n) : [];
  const stroke = s => s && Array.isArray(s.p) ? { f: int(s.f, 0, 4), ...(s.dot ? { dot: 1 } : {}), ...(s.boom ? { boom: 1 } : {}), p: arr(s.p, 900).filter(Array.isArray).map(p => [num(p[0], 0, 1), num(p[1], -1, 15)]) } : null;
  const work = w => { if (!w || typeof w !== 'object') return null; const cells = int(w.cells, 6, 400), S = arr(w.strokes, 500).map(stroke).filter(s => s && s.p.length); return S.length ? { f: int(w.f, 0, 4), cells, strokes: S, notes: arr(w.notes, 1500).filter(Array.isArray).map(n => [int(n[0], 0, cells - 1), int(n[1], 1, cells), int(n[2], 0, 14), int(n[3], 0, 4), n[4] ? 1 : 0]), heart: HEARTS.some(q => q.id === w.heart) ? w.heart : null, mood: ['joy', 'sad', 'calm'].includes(w.mood) ? w.mood : null, at: num(w.at, 0, 4e12), n: int(w.n, 1, 999) } : null; };
  const scenes = (to, from) => { for (const K of CHAPTERS) { const w = work(from && from[K.id]); if (!w) continue; const a = work(from[K.id].first); if (a) w.first = a; if (giveScene(to, K, w)) r.works++; } };
  const map = {}; for (const q of arr(o.kids, 200)) {
    if (!q || !key(q.id)) continue; const name = text(q.name, 8).trim() || '친구', same = D.kids.filter(k => k.name === name); let k = D.kids.find(k => k.id === q.id) || (same.length === 1 && arr(o.kids, 200).filter(x => x && x.name === q.name).length === 1 ? same[0] : null);
    if (!k) { k = { id: q.id, name, f: int(q.f, 0, 4), mark: arr(q.mark, 30).filter(Array.isArray).map(p => p.slice(0, 300).map(v => int(v, 0, 100))).filter(p => p.length > 1), at: num(q.at, 0, 4e12), done: {}, piano: {} }; if (!k.mark.length) k.mark = null; D.kids.push(k); r.kids++; }
    map[q.id] = k.id; scenes(k, q.done); for (const [s, v] of Object.entries(q.piano || {}).slice(0, 200)) if (v && !k.piano[s]) k.piano[text(s, 60)] = { n: int(v.n, 1, 9999), hit: int(v.hit, 0, 9999), all: int(v.all, 1, 9999), step: int(v.step, 0, 2), at: num(v.at, 0, 4e12) };
  }
  if (o.guest) scenes(D.guest, o.guest.done); const have = new Set(D.album.map(w => w.id));
  for (const w of arr(o.album, 2000)) { if (!w || !key(w.id) || have.has(w.id) || !['free', 'relay'].includes(w.kind)) continue; const q = work(w); if (!q) continue; have.add(w.id); D.album.push({ ...q, id: w.id, kind: w.kind, by: map[w.by] || null, title: text(w.title, 60) || '노래', ...(w.kind === 'relay' ? { n: int(w.n, 2, 30), bars: int(w.bars, 2, 30), who: arr(w.who, 30).map(v => map[v] || null) } : {}) }); r.works++; }
  D.album.sort((a, b) => b.at - a.at); const seen = new Set(D.log.map(e => e.kind + e.at)); for (const e of arr(o.log, 3000)) { if (!e || !LOGS[e.kind] || seen.has(e.kind + e.at)) continue; D.log.push({ kind: e.kind, at: num(e.at, 0, 4e12), by: map[e.by] || null, ...(e.with ? { with: map[e.with] || null } : {}), ...(e.who ? { who: arr(e.who, 30).map(v => map[v]).filter(Boolean) } : {}), ...(e.id ? { id: text(e.id, 12) } : {}), ...(e.heart ? { heart: text(e.heart, 12) } : {}), ...(e.mood ? { mood: text(e.mood, 12) } : {}), ...(e.level ? { level: text(e.level, 6) } : {}), ...(e.title ? { title: text(e.title, 60) } : {}), ...(e.song ? { song: text(e.song, 60) } : {}), ...(e.n ? { n: int(e.n, 1, 30) } : {}), ...(e.all ? { all: int(e.all, 1, 9999), hit: int(e.hit, 0, 9999), step: int(e.step, 0, 2) } : {}) }); } D.log.sort((a, b) => a.at - b.at);
  Save.save(); return r;
}
