/* Dotlearns EP002 lab · © 2026 Dotlearns. All rights reserved. */
(function () {
  const S = window.HideSim, $ = id => document.getElementById(id);
  const C = { pine: '#2E6A59', floor: '#357564', grid: 'rgba(188,223,210,.10)', wall: '#12302A', cream: '#F6F3EA', leaf: '#C2F07A', sage: '#BCDFD2', deep: '#12302A' };
  let W = null, RUN = null, SCORE = null; const SETS = [null, null, null], SRC = ['champs.bin', 'champs-catch1.bin', 'champs-catch2.bin'], TAGS = ['', ' (catch only, run 1)', ' (catch only, run 2)'];
  const hOff = g => st.hset * SET_LEN + S.offsets(g, 0), kOff = (g, k) => (k === undefined ? st.kset : k) * SET_LEN + S.offsets(g, 1); let SET_LEN = 0;
  const st = { hset: 0, kset: 0, hg: 580, kg: 800, cfg: 117, speed: 1, rules: Object.assign({}, S.DEFAULTS), trace: null, res: null, t0: 0, playing: false, last: 0, simT: 0 };

  const cv = $('stage'), cx = cv.getContext('2d');
  const PAD = 30, SC = (cv.width - 2 * PAD) / S.AW;
  const P = (x, y) => [PAD + x * SC, PAD + y * SC];

  /* ---------- drawing ---------- */
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  let bgCache = null;
  function arena() {
    if (!bgCache) {
      bgCache = document.createElement('canvas'); bgCache.width = cv.width; bgCache.height = cv.height;
      const c = bgCache.getContext('2d');
      c.fillStyle = C.pine; c.fillRect(0, 0, cv.width, cv.height);
      const [x0, y0] = P(0, 0), [x1, y1] = P(S.AW, S.AH);
      rr(c, x0, y0, x1 - x0, y1 - y0, 18); c.fillStyle = C.floor; c.fill();
      c.strokeStyle = C.grid; c.lineWidth = 2;
      for (let i = 1; i < S.AW; i++) { const [X] = P(i, 0); c.beginPath(); c.moveTo(X, y0 + 3); c.lineTo(X, y1 - 3); c.stroke(); }
      for (let j = 1; j < S.AH; j++) { const [, Y] = P(0, j); c.beginPath(); c.moveTo(x0 + 3, Y); c.lineTo(x1 - 3, Y); c.stroke(); }
      for (const w of S.WALLS) { const [X, Y] = P(w[0], w[1]); c.fillStyle = 'rgba(0,0,0,.22)'; rr(c, X + 4, Y + 10, w[2] * SC, w[3] * SC, 9); c.fill(); c.fillStyle = C.wall; rr(c, X, Y, w[2] * SC, w[3] * SC, 9); c.fill(); }
    }
    cx.drawImage(bgCache, 0, 0);
  }
  function cone(x, y, h, half, range, col, sees) {
    const n = Math.max(24, Math.round(half * 50)); const [X, Y] = P(x, y);
    cx.beginPath(); cx.moveTo(X, Y);
    for (let i = 0; i <= n; i++) { const a = h - half + 2 * half * i / n; const d = Math.min(range, S.cast(x, y, Math.cos(a), Math.sin(a))); const [px, py] = P(x + Math.cos(a) * d, y + Math.sin(a) * d); cx.lineTo(px, py); }
    cx.closePath();
    const g = cx.createRadialGradient(X, Y, 0, X, Y, range * SC); g.addColorStop(0, col + (sees ? '66' : '3a')); g.addColorStop(1, col + '00'); cx.fillStyle = g; cx.fill();
  }
  function body(x, y, h, hunter, alpha) {
    const [X, Y] = P(x, y), R = 0.44 * SC; cx.globalAlpha = alpha;
    cx.fillStyle = 'rgba(0,0,0,.25)'; cx.beginPath(); cx.arc(X + 3, Y + R * .22, R, 0, 7); cx.fill();
    cx.fillStyle = hunter ? C.deep : C.cream; cx.beginPath(); cx.arc(X, Y, R, 0, 7); cx.fill();
    if (hunter) { cx.strokeStyle = C.cream; cx.lineWidth = 5; cx.beginPath(); cx.arc(X, Y, R - 3, 0, 7); cx.stroke(); }
    const ex = X + Math.cos(h) * R * .55, ey = Y + Math.sin(h) * R * .55;
    cx.fillStyle = hunter ? C.cream : C.leaf; cx.beginPath(); cx.arc(ex, ey, R * .32, 0, 7); cx.fill();
    cx.fillStyle = C.deep; cx.beginPath(); cx.arc(ex + Math.cos(h) * R * .08, ey + Math.sin(h) * R * .08, R * .16, 0, 7); cx.fill();
    cx.globalAlpha = 1;
  }
  function lerpAng(a, b, u) { let d = (b - a + Math.PI) % (2 * Math.PI); if (d < 0) d += 2 * Math.PI; return a + (d - Math.PI) * u; }
  function frame(simT) {
    arena(); const tr = st.trace; if (!tr) return;
    const n = st.res.steps, f = Math.max(0, Math.min(simT / S.DT, n - 1)), i = Math.floor(f), j = Math.min(i + 1, n - 1), u = f - i;
    const g = k => tr[i * 8 + k] + (tr[j * 8 + k] - tr[i * 8 + k]) * u;
    for (let k = Math.max(0, i - 50); k < i; k += 2) {   // trails
      const a = (k - (i - 50)) / 50;
      let [X, Y] = P(tr[k * 8], tr[k * 8 + 1]); cx.fillStyle = `rgba(246,243,234,${.35 * a})`; cx.beginPath(); cx.arc(X, Y, 6, 0, 7); cx.fill();
      [X, Y] = P(tr[k * 8 + 3], tr[k * 8 + 4]); cx.fillStyle = `rgba(18,48,42,${.45 * a})`; cx.beginPath(); cx.arc(X, Y, 6, 0, 7); cx.fill();
    }
    const hx = g(0), hy = g(1), hh = lerpAng(tr[i * 8 + 2], tr[j * 8 + 2], u), kx = g(3), ky = g(4), kh = lerpAng(tr[i * 8 + 5], tr[j * 8 + 5], u);
    cone(kx, ky, kh, st.rules.kFov, st.rules.range, '#C2F07A', tr[i * 8 + 7] > 0);
    const caught = st.res.caught && simT >= st.res.t - 1e-6;
    body(hx, hy, hh, false, caught ? .6 : 1); body(kx, ky, kh, true, 1);
    if (caught) { const [X, Y] = P(hx, hy); cx.strokeStyle = C.cream; cx.lineWidth = 6; cx.beginPath(); cx.arc(X, Y, S.TAG * SC, 0, 7); cx.stroke(); }
    let seenN = 0; for (let k = 0; k <= i; k++) seenN += tr[k * 8 + 7];
    $('seen').textContent = Math.round(100 * seenN / (i + 1)) + '%';
    const s = Math.min(simT, st.res.t); $('clock').textContent = '0:' + String(Math.floor(s)).padStart(2, '0');
  }

  /* ---------- matches ---------- */
  function runMatch(autoplay) {
    if (!W) return;
    st.res = S.play(W, hOff(st.hg), kOff(st.kg), st.cfg, st.rules, true); st.trace = st.res.trace;
    $('who').textContent = `Hider gen ${st.hg}${TAGS[st.hset]} · Hunter gen ${st.kg}${TAGS[st.kset]}`; $('matchNo').textContent = 'Match #' + st.cfg;
    $('flash').classList.remove('on'); st.simT = 0; frame(0);
    if (autoplay) { st.playing = true; st.last = performance.now(); requestAnimationFrame(tick); }
  }
  function tick(now) {
    if (!st.playing) return;
    st.simT = Math.max(0, st.simT + Math.max(0, now - st.last) / 1000 * st.speed); st.last = now;
    if (st.simT >= st.res.t) {
      st.simT = st.res.t; frame(st.simT); st.playing = false;
      const fl = $('flash'); fl.textContent = st.res.caught ? `CAUGHT · ${st.res.t.toFixed(1)} s` : 'SURVIVED 30 s'; fl.classList.add('on');
      return;
    }
    frame(st.simT); requestAnimationFrame(tick);
  }

  /* ---------- charts ---------- */
  function lineChart(canvas, series, opts) {
    const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    canvas.width = r.width * dpr; canvas.height = r.height * dpr; const c = canvas.getContext('2d'); c.scale(dpr, dpr);
    const w = r.width, h = r.height, L = 40, B = 22, T = 10;
    c.clearRect(0, 0, w, h); c.font = '11px Inter, sans-serif'; c.fillStyle = C.sage; c.strokeStyle = 'rgba(188,223,210,.18)';
    for (const v of [0, .5, 1]) { const y = T + (h - T - B) * (1 - v); c.beginPath(); c.moveTo(L, y); c.lineTo(w - 8, y); c.stroke(); c.fillText(Math.round(v * 100) + '%', 4, y + 4); }
    for (const g of [1, 200, 400, 600, 800]) { const x = L + (w - L - 8) * (g - 1) / 799; c.textAlign = g === 800 ? 'right' : g === 1 ? 'left' : 'center'; c.fillText(g, x, h - 6); } c.textAlign = 'left';
    for (const s of series) {
      c.strokeStyle = s.col; c.lineWidth = 2.5; c.beginPath();
      s.pts.forEach(([g, v], k) => { const x = L + (w - L - 8) * (g - 1) / 799, y = T + (h - T - B) * (1 - v); k ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
    }
    if (opts && opts.mark) { const [g, v] = opts.mark; const x = L + (w - L - 8) * (g - 1) / 799, y = T + (h - T - B) * (1 - v); c.fillStyle = C.cream; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); }
  }
  function smooth(a, k) { return a.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - k); j <= Math.min(a.length - 1, i + k); j++) { s += a[j]; n++; } return s / n; }); }
  function drawRunChart() {
    if (!RUN) return; const sm = smooth(RUN.catch, 4);
    lineChart($('chartRun'), [{ col: C.leaf, pts: sm.map((v, i) => [i + 1, v]) }], { mark: [st.hg, sm[st.hg - 1]] });
  }

  /* ---------- many matches ---------- */
  function batch(hg, kg, n, cfg0, ks) { let c = 0, t = 0, s = 0; for (let k = 0; k < n; k++) { const r = S.play(W, hOff(hg), kOff(kg, ks), cfg0 + k, st.rules, false); c += r.caught; t += r.t; s += r.seen; } return { c, t: t / n, s: s / n }; }
  $('runMany').onclick = () => {
    $('manyStatus').textContent = 'Running…';
    setTimeout(() => { const r = batch(st.hg, st.kg, 200, 0); $('res').hidden = false;
      $('rC').textContent = Math.round(r.c / 2) + '%'; $('rT').textContent = r.t.toFixed(1) + ' s'; $('rS').textContent = Math.round(r.s * 100) + '%';
      $('manyStatus').textContent = `Hider gen ${st.hg} vs hunter gen ${st.kg}: ${r.c} catches in 200 matches.`; }, 30);
  };
  $('sweep').onclick = () => {
    const gens = []; for (let g = 1; g <= 800; g += 20) gens.push(g); gens.push(800);
    const pts = []; let i = 0; $('sweepNote').textContent = 'Testing…';
    (function step() {
      const g = gens[i]; const r = batch(g, st.kg, 40, 1000); pts.push([g, r.c / 40]);
      lineChart($('chartSweep'), [{ col: C.leaf, pts }]);
      $('sweepNote').textContent = `Hider generation ${g} vs hunter generation ${st.kg}: caught ${r.c} of 40.`;
      if (++i < gens.length) setTimeout(step, 0);
      else $('sweepNote').textContent = `How often the gen-${st.kg} hunter catches hiders from every stage of the run (40 matches each). Lower is better for the hider.`;
    })();
  };

  /* ---------- change the score ---------- */
  let loading = null;
  function loadSets() {   // the catch-only brains load only when somebody opens this tab
    if (!loading) loading = Promise.all([fetch(SRC[1]).then(ok), fetch(SRC[2]).then(ok), fetch('catch-only.json').then(r => r.json())]).then(([a, b, j]) => {
      SETS[1] = S.decodeF16(a); SETS[2] = S.decodeF16(b); SCORE = j;
      const all = new Float32Array(SET_LEN * 3); SETS.forEach((x, i) => all.set(x, i * SET_LEN)); W = all;
    }).catch(e => { loading = null; throw e; });
    return loading;
  }
  function ok(r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }
  function scoreFail() { $('cmpNote').textContent = 'Could not load the catch-only brains. Please open this tab again.'; }
  function segs() { for (const [id, v] of [['hset', st.hset], ['kset', st.kset]]) document.querySelectorAll('#' + id + ' button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.set === v)); }
  function drawScore() {
    if (!SCORE || !RUN || !$('p-score').classList.contains('on')) return;
    const L = a => smooth(a, 8).map((v, i) => [i + 1, v]);
    lineChart($('chartScore'), [{ col: '#FF9E80', pts: L(SCORE.catch2) }, { col: C.cream, pts: L(SCORE.catch1) }, { col: C.leaf, pts: L(RUN.catch) }]);
  }
  for (const id of ['hset', 'kset']) document.querySelectorAll('#' + id + ' button').forEach(b => b.onclick = () => loadSets().then(() => { st[id] = +b.dataset.set; segs(); $('cmpRes').hidden = true; runMatch(true); }).catch(scoreFail));
  $('cmp').onclick = () => { $('cmpNote').textContent = 'Running 600 matches…'; loadSets().then(() => {
    let i = 0; const out = []; $('cmpRes').hidden = false; for (const k of [0, 1, 2]) $('c' + k).textContent = '…';
    (function step() { const r = batch(st.hg, st.kg, 200, 0, i); out.push(r.c); $('c' + i).textContent = Math.round(r.c / 2) + '%';
      if (++i < 3) setTimeout(step, 20); else $('cmpNote').textContent = `Gen-${st.kg} hunters against the gen-${st.hg} hider${TAGS[st.hset]}, 200 matches each.`; })();
  }).catch(scoreFail); };

  /* ---------- controls ---------- */
  const bind = (id, fn) => $(id).addEventListener('input', fn);
  bind('hg', e => { st.hg = +e.target.value; $('hgl').textContent = st.hg; drawRunChart(); runMatch(false); });
  bind('kg', e => { st.kg = +e.target.value; $('kgl').textContent = st.kg; runMatch(false); });
  $('play').onclick = () => runMatch(true);
  $('next').onclick = () => { st.cfg = Math.floor(Math.random() * 1000); runMatch(true); };
  document.querySelectorAll('.seg button[data-sp]').forEach(b => b.onclick = () => { st.speed = +b.dataset.sp; document.querySelectorAll('.seg button[data-sp]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  document.querySelectorAll('[data-pre]').forEach(b => b.onclick = () => {
    const [h, k, c] = b.dataset.pre.split(',').map(Number); st.hg = h; st.kg = k; st.cfg = c; st.hset = st.kset = 0; segs();
    $('hg').value = h; $('kg').value = k; $('hgl').textContent = h; $('kgl').textContent = k; drawRunChart(); runMatch(true);
  });
  const rulesUI = () => {
    $('ksl').textContent = st.rules.kSpeed.toFixed(1) + ' m/s';
    $('ktl').textContent = (st.rules.kSpeed / st.rules.kTurn).toFixed(2) + ' m';
    $('kfl').textContent = Math.round(st.rules.kFov * 2 * 180 / Math.PI) + '°';
    $('rgl').textContent = st.rules.range + ' m';
  };
  bind('ks', e => { st.rules.kSpeed = +e.target.value; rulesUI(); runMatch(false); });
  bind('kt', e => { st.rules.kTurn = +e.target.value; rulesUI(); runMatch(false); });
  bind('kf', e => { st.rules.kFov = Math.min(Math.PI, +e.target.value / 2 * Math.PI / 180); rulesUI(); runMatch(false); });
  bind('rg', e => { st.rules.range = +e.target.value; rulesUI(); runMatch(false); });
  $('resetRules').onclick = () => { st.rules = Object.assign({}, S.DEFAULTS); $('ks').value = 2.8; $('kt').value = 3; $('kf').value = 140; $('rg').value = 12; rulesUI(); runMatch(false); };
  document.querySelectorAll('.tab').forEach(t => t.onclick = () => {
    document.querySelectorAll('.tab').forEach(x => x.setAttribute('aria-selected', x === t));
    document.querySelectorAll('.panel').forEach(p => p.classList.toggle('on', p.id === 'p-' + t.dataset.p));
    if (t.dataset.p === 'match') drawRunChart();
    if (t.dataset.p === 'score') loadSets().then(drawScore).catch(scoreFail);
  });
  function openHash() { if (location.hash === '#score') { document.querySelector('.tab[data-p=score]').click(); setTimeout(() => $('p-score').scrollIntoView({ behavior: 'smooth', block: 'center' }), 400); } }
  window.addEventListener('hashchange', openHash);
  window.addEventListener('resize', () => { drawRunChart(); drawScore(); });

  /* ---------- load ---------- */
  arena();
  Promise.all([fetch('champs.bin').then(r => r.arrayBuffer()), fetch('run2.json').then(r => r.json())]).then(([b, j]) => {
    W = S.decodeF16(b); SETS[0] = W; SET_LEN = W.length; RUN = j; rulesUI(); drawRunChart(); runMatch(true); openHash();
  }).catch(() => { $('who').textContent = 'Could not load the brains. Please refresh.'; });
})();
