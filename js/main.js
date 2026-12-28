/* 시작. 새 판이 올라와 화면이 다시 열려도 그리던 그림은 이어 그린다 */
(async () => {
  Save.load(); Voice.init(); const root = document.documentElement, hot = window.claude && claude.hot;
  const pk = S => S.map(q => ({ ...Score.pack(q), c: q.c, boom: q.boom, b: q.b }));
  const keep = () => { const m = App.mode, S = m && m.strokes; if (m instanceof Relay && m.parts.length && !m.kept) return { relay: { n: m.n, i: m.i, name: m.name, parts: m.parts.map(p => ({ ...p, strokes: pk(p.strokes) })) } }; if (!S || !S.length) return {}; const s = pk(S); return m instanceof Chapter && /draw|listen|play/.test(m.phase) ? { ch: m.i, s, rep: m.rep } : m instanceof Free ? { free: 1, s } : {}; };
  try { hot && hot.snapshot && hot.snapshot(keep); } catch (e) { }
  const back = hot && hot.ready ? await Promise.race([new Promise(ok => { try { hot.ready(d => ok(d || {})); } catch (e) { ok({}); } }), wait(1500).then(() => ({}))]) : hot && hot.data || {};
  try { await Promise.all([Rig.load(n => (window.ASSET ? window.ASSET[n] : 'img/' + n + '.webp')), document.fonts ? Promise.race([document.fonts.load('20px Jua', '가도레미a1').catch(() => 0), wait(2500)]) : 0]);      // 글꼴은 못 받아도 기기 글꼴로 시작한다
    } catch (e) { console.error(e); $('#load').classList.add('bad'); return; }
  App.init(); root.classList.toggle('no-full', !document.fullscreenEnabled);
  if (back.ch != null && CHAPTERS[back.ch]) { const m = new Chapter(back.ch); App.set(m); m.act('skip'); m.strokes = back.s; m.ver = 1; if (back.rep) { m.rep = 1; m.targets.push({ c: m.K.boom, u: (m.K.boom + .5) / m.cells, v: 8, boom: 1 }); } m.check(true); }
  else if (back.relay && back.relay.parts && back.relay.parts.length) { const m = new Relay(); App.set(m); Object.assign(m, back.relay); m.i < m.n ? m.hand() : m.show(); }
  else App.set(back.free ? new Free({ strokes: back.s }) : new Home());
  root.classList.add('ready');
  /* 글꼴이 늦게 도착하면, 미리 그려 둔 바탕(건반 이름 따위)을 새 글꼴로 한 번 더 그린다 */
  if (document.fonts && !document.fonts.check('20px Jua', '가a')) document.fonts.load('20px Jua', '가도레미a1').then(L => { if (L.length) { App.force = 1; App.resize(); } }).catch(() => { });
  setTimeout(() => Snd.Bank.load(), 200);                         // 악기 녹음은 첫 화면이 뜬 뒤 뒤에서 불러온다
})();
