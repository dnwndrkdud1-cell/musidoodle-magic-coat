/* 종이 인형: 원화에서 팔, 다리, 눈, 입을 떼어 따로 움직인다 */
const FR = [                                    // 뮤지두들 앱과 같은 순서와 색
  { id: 'tomato', name: '토마토', color: '#e44d2d', soft: '#ffd9cb', inst: '실로폰', fam: '타악기' },
  { id: 'carrot', name: '당근', color: '#eb6c02', soft: '#ffe2bd', inst: '플루트', fam: '목관악기' },
  { id: 'potato', name: '감자', color: '#f8b61c', soft: '#fff0c2', inst: '피아노', fam: '건반악기' },
  { id: 'onion', name: '양파', color: '#10a956', soft: '#d3f2d6', inst: '호른', fam: '금관악기' },
  { id: 'garlic', name: '마늘', color: '#0073bd', soft: '#d6e9fb', inst: '바이올린', fam: '현악기' },
];
const Rig = (() => {
  const D = /*RIG*/{"tomato":{"w":454,"h":512,"hips":[[215,432],[268,430]],"parts":{"armR":{"pivot":[388,250],"src":[687,0,100,108],"at":[387.0,246.5]},"mouth":{"pivot":[252.0,258.0],"src":[687,112,124,121],"at":[211.0,255.0]},"eyes":{"pivot":[226.0,226.0],"src":[687,237,244,184],"at":[145.0,165.0]}},"body":[0,0,681,768],"scale":1.5},"carrot":{"w":228,"h":471,"hips":[[140,418],[160,420]],"parts":{"armR":{"pivot":[177,250],"src":[348,0,76,80],"at":[175.0,248.0]},"armL":{"pivot":[76,285],"src":[348,84,64,105],"at":[40.0,283.5]},"mouth":{"pivot":[135.0,234.0],"src":[348,193,91,70],"at":[105.0,231.0]},"eyes":{"pivot":[138.5,205.0],"src":[348,267,128,109],"at":[96.0,169.0]}},"body":[0,0,342,706],"scale":1.5},"potato":{"w":499,"h":512,"hips":[[246,452],[296,452]],"parts":{"armR":{"pivot":[406,201],"src":[754,0,147,168],"at":[401.0,94.0]},"armL":{"pivot":[103,269],"src":[754,172,162,166],"at":[0.0,167.5]},"mouth":{"pivot":[268.0,260.0],"src":[754,342,298,183],"at":[169.0,257.5]},"eyes":{"pivot":[262.0,226.0],"src":[754,529,304,178],"at":[161.0,167.0]}},"body":[0,0,748,768],"scale":1.5},"onion":{"w":442,"h":512,"hips":[[178,448],[222,446]],"parts":{"mouth":{"pivot":[251.0,196.0],"src":[669,0,114,91],"at":[213.5,193.0]},"eyes":{"pivot":[237.0,159.0],"src":[669,95,253,181],"at":[153.0,99.0]}},"body":[0,0,663,768],"scale":1.5},"garlic":{"w":305,"h":512,"hips":[[160,446],[202,450]],"parts":{"armR":{"pivot":[250,314],"src":[464,0,86,92],"at":[247.5,254.5]},"mouth":{"pivot":[175.0,256.0],"src":[464,96,157,166],"at":[123.0,253.0]}},"body":[0,0,458,768],"scale":1.5}}/*END*/, IM = {};
  const LID = { tomato: [[193, 252, 32], [262, 222, 30]], carrot: [[120, 214, 15], [158, 204, 14]], potato: [[210, 238, 36], [312, 218, 36]], onion: [[198, 182, 32], [279, 160, 32]] };
  const MO = { tomato: [250, 294, 26], carrot: [136, 252, 17], potato: [268, 316, 44], onion: [250, 228, 24], garlic: [172, 304, 30] };   // 표정 입: 시무룩, 덜덜, 앗
  const X = {                                    // 인형마다 다른 몸짓
    tomato: { cx: 238, foot: 34, singW: .06, chest: 300 }, carrot: { cx: 146, foot: 24, singW: .1, chest: 270 },
    potato: { cx: 270, foot: 38, singW: .02, chest: 300 }, onion: { cx: 205, foot: 40, singW: 0, chest: 260 }, garlic: { cx: 180, foot: 40, singW: .05, chest: 300 },
  };
  /* 인터넷이 잠깐 끊겨도 바로 포기하지 않고 몇 번 다시 받아 본다 */
  function load(src) { return Promise.all(FR.map(f => new Promise((ok, no) => { let n = 0; const go = () => { const i = new Image(); i.onload = () => { IM[f.id] = i; ok(); }; i.onerror = () => ++n < 5 ? setTimeout(go, 600 * n) : no(new Error('img ' + f.id)); i.src = src(f.id); }; go(); }))); }
  function part(c, id, k, fn) { const d = D[id], p = d.parts[k]; if (!p) return; c.save(); c.translate(p.pivot[0], p.pivot[1]); fn && fn(c); c.translate(-p.pivot[0], -p.pivot[1]); const s = p.src; c.drawImage(IM[id], s[0], s[1], s[2], s[3], p.at[0], p.at[1], s[2] / d.scale, s[3] / d.scale); c.restore(); }
  function leg(c, hx, hy, fx, fy, w, big) {      // 엉덩이 → 발목, 끝에 신발 한 짝
    const kx = (hx + fx) / 2 + (fx - hx) * .15 + 5, ky = (hy + fy) / 2 - 3; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#0d0a10'; c.lineWidth = w;
    c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo(kx, ky, fx, fy - 6); c.stroke();
    c.beginPath(); c.ellipse(fx + big * .42, fy - 2, big * .52, big * .28, -.08, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.stroke();
  }
  /* pose: run 0..1, ph 걸음 위상, tilt, sq 눌림, mouth 0..1, blink 0..1, wave 라디안, up 몸 띄우기, shadow */
  function draw(c, id, x, y, H, o = {}) {
    const d = D[id], im = IM[id]; if (!im || !d) return; const s = H / 512, e = X[id], run = o.run || 0, ph = o.ph || 0, sq = o.sq || 0, bob = run * Math.abs(Math.sin(ph)) * 13 + (o.bob || 0), base = id === 'carrot' ? 466 : 506;
    c.save(); c.translate(x, y); if (o.alpha != null) c.globalAlpha *= o.alpha;
    if (o.shadow !== 0) { const u = clamp(1 - (o.up || 0) / (H * .8), .25, 1); c.save(); c.scale(1, .22); c.beginPath(); c.arc(0, 0, H * .27 * u, 0, TAU); c.fillStyle = `rgba(35,12,70,${.17 * u})`; c.fill(); c.restore(); }
    c.translate(0, -(o.up || 0)); c.rotate(o.tilt || 0); c.scale((o.flip ? -1 : 1) * s, s); c.translate(-e.cx, -base);
    const sqz = () => { c.translate(e.cx, base); c.scale(1 + sq, 1 - sq); c.translate(-e.cx, -base - bob); }, lw = id === 'carrot' ? 5.5 : 8.5;
    const legs = () => d.hips.forEach((hp, i) => { const a = ph + i * Math.PI, sw = Math.sin(a) * 30 * run, up = Math.max(0, Math.cos(a)) * 26 * run, hx = hp[0], hy = hp[1] - bob - sq * 40; leg(c, hx, hy, hx + sw - 3, base - up, lw, e.foot); });
    c.save(); sqz();
    if (o.behind) o.behind(c, d);
    part(c, id, 'armL', k => k.rotate(o.wave != null ? Math.sin(o.wave) * .32 : 0));
    const b = d.body; c.drawImage(im, b[0], b[1], b[2], b[3], 0, 0, b[2] / d.scale, b[3] / d.scale);
    const m = o.mouth || 0, fm = o.face && m < .12;
    if (fm) { const [x, y, w] = MO[id], lw = id === 'carrot' ? 5 : 8.5; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = lw; c.strokeStyle = '#e60012'; c.beginPath(); if (o.face === 'o') { c.ellipse(x, y, w * .42, w * .5, 0, 0, TAU); c.fillStyle = '#fff'; c.fill(); } else if (o.face === 'wavy') { for (let i = 0; i <= 16; i++) { const q = i / 16; c[i ? 'lineTo' : 'moveTo'](x - w + q * 2 * w, y + Math.sin(q * 9.4 + App.t * 26) * w * .16); } } else { c.moveTo(x - w * .8, y + w * .32); c.quadraticCurveTo(x, y - w * .42, x + w * .8, y + w * .32); } c.stroke(); } else
    if (id === 'onion') {
      if (m > .06) { const M = [[222, 213], [250, 222], [279, 204], [274, 222 + 26 * m], [250, 238 + 34 * m], [228, 226 + 22 * m]]; Art.trace(c, Art.spline(M, true, 4)); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 8.5; c.lineJoin = 'round'; c.strokeStyle = '#e60012'; c.stroke(); }
      else part(c, id, 'mouth');
    } else part(c, id, 'mouth', k => k.scale(1 - m * e.singW, o.mouth == null ? 1 : .62 + m * .62));
    if (D[id].parts.eyes) { if (o.shut || o.blink > .5) for (const [x, y, w] of LID[id]) { c.beginPath(); c.moveTo(x - w, y - w * .1); c.quadraticCurveTo(x, y + w * .55, x + w, y - w * .2); c.lineWidth = id === 'carrot' ? 5 : 8.5; c.lineCap = 'round'; c.strokeStyle = '#0d0a10'; c.stroke(); } else part(c, id, 'eyes'); }
    const robe = o.front && id === 'onion'; if (robe) { c.restore(); legs(); c.save(); sqz(); }
    if (o.front) o.front(c, d);
    c.restore(); if (!robe) legs();
    part(c, id, 'armR', k => { k.translate(0, -bob); k.rotate(o.wave != null ? Math.sin(o.wave + 1) * .34 : Math.sin(ph) * .4 * run); });
    c.restore();
  }
  return { load, draw, IM, D, X };
})();
