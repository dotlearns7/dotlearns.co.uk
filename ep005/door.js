// Dotlearns EP005 door sim: an exact port of engine/door.c (same rules, same brain).
const DOOR = (() => {
  const W = 10, H = 6, WALLX = 7, DY0 = 2.4, DY1 = 3.6, PLX = 3, PLY = 5, PLR = 0.45, EXITX = 8.6, R = 0.22, VMAX = 1.6, TMAX = 3.0, DT = 0.1;
  const NIN = 13, NHID = 10, NOUT = 2, GSIZE = NIN * NHID + NHID * NOUT;
  function walls(g, open, px) {
    if (g.x < R) g.x = R; if (g.y < R) g.y = R; if (g.y > H - R) g.y = H - R; if (g.x > W - R) g.x = W - R;
    const inGap = g.y > DY0 + R && g.y < DY1 - R;
    if (Math.abs(g.x - WALLX) < R + 0.05) {
      if (!(open && inGap)) {
        if (open && g.y > DY0 && g.y < DY1) { if (g.y < DY0 + R) g.y = DY0 + R; if (g.y > DY1 - R) g.y = DY1 - R; }
        else g.x = px < WALLX ? WALLX - R - 0.05 : WALLX + R + 0.05;
      }
    }
  }
  // starts [ax, ay, bx, by]; returns {frames:[...], exits, tout:[a,b], plate:[a,b], first:[a,b]}
  function run(gn, st, delay, seconds = 40, record = true) {
    const ag = [{ x: st[0], y: st[1], a: 0, out: 0, tout: -1 }, { x: st[2], y: st[3], a: 0, out: 0, tout: -1 }];
    let openLeft = 0, bestX = 0; const steps = Math.round(seconds / DT); const frames = []; const plate = [0, 0], first = [-1, -1];
    const inp = new Float64Array(NIN), hid = new Float64Array(NHID), out = new Float64Array(NOUT);
    for (let s = 0; s < steps; s++) {
      const onp = [0, 0], px = [ag[0].x, ag[1].x];
      for (let i = 0; i < 2; i++) onp[i] = !ag[i].out && Math.hypot(ag[i].x - PLX, ag[i].y - PLY) < PLR ? 1 : 0;
      if (onp[0] || onp[1]) openLeft = delay; else if (openLeft > 0) openLeft -= DT;
      const open = onp[0] || onp[1] || openLeft > 0;
      for (let i = 0; i < 2; i++) {
        const g = ag[i], o = ag[1 - i]; if (g.out) continue; px[i] = g.x;
        if (onp[i]) { plate[i] += DT; if (first[i] < 0) first[i] = (s + 1) * DT; }
        const ca = Math.cos(g.a), sa = Math.sin(g.a); let k = 0;
        const tx = [PLX, WALLX, 9.3, o.x], ty = [PLY, 3.0, 3.0, o.y];
        for (let t = 0; t < 4; t++) { const dx = tx[t] - g.x, dy = ty[t] - g.y; inp[k++] = (dx * ca + dy * sa) / 5; inp[k++] = (-dx * sa + dy * ca) / 5; }
        inp[k++] = open ? 1 : -1; inp[k++] = onp[i] ? 1 : -1; inp[k++] = onp[1 - i] ? 1 : -1; inp[k++] = o.out ? 1 : -1; inp[k++] = 1;
        for (let j = 0; j < NHID; j++) { let z = 0; for (let q = 0; q < NIN; q++) z += inp[q] * gn[q * NHID + j]; hid[j] = Math.tanh(z); }
        for (let m = 0; m < NOUT; m++) { let z = 0; for (let j = 0; j < NHID; j++) z += hid[j] * gn[NIN * NHID + j * NOUT + m]; out[m] = Math.tanh(z); }
        const v = VMAX * 0.5 * (out[0] + 1), w = TMAX * out[1];
        g.a += w * DT; g.x += v * Math.cos(g.a) * DT; g.y += v * Math.sin(g.a) * DT;
      }
      if (!ag[0].out && !ag[1].out) {
        const dx = ag[1].x - ag[0].x, dy = ag[1].y - ag[0].y, d = Math.hypot(dx, dy);
        if (d < 2 * R && d > 1e-9) { const p = (2 * R - d) / 2 / d; ag[0].x -= dx * p; ag[0].y -= dy * p; ag[1].x += dx * p; ag[1].y += dy * p; }
      }
      for (let i = 0; i < 2; i++) if (!ag[i].out) {
        walls(ag[i], open, px[i]); if (ag[i].x > bestX) bestX = ag[i].x;
        if (ag[i].x > EXITX) { ag[i].out = 1; ag[i].tout = (s + 1) * DT; }
      }
      if (record) frames.push([ag[0].x, ag[0].y, ag[0].a, ag[0].out, ag[1].x, ag[1].y, ag[1].a, ag[1].out, open ? 1 : 0, (onp[0] || onp[1]) ? 1 : 0]);
      if (ag[0].out && ag[1].out) break;
    }
    const exits = ag[0].out + ag[1].out;
    let score = 0; for (const g of ag) if (g.out) score += 10 + 5 * (1 - g.tout / seconds);
    if (exits < 2) score += 2 * (bestX > EXITX ? 1 : bestX / EXITX);
    return { frames, exits, tout: [ag[0].tout, ag[1].tout], plate, first, score };
  }
  function randomRoom(rnd = Math.random) {
    for (;;) {
      const a = [0.6 + rnd() * 4.9, 0.6 + rnd() * 4.8], b = [0.6 + rnd() * 4.9, 0.6 + rnd() * 4.8];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 1 && Math.hypot(a[0] - 3, a[1] - 5) > 0.8 && Math.hypot(b[0] - 3, b[1] - 5) > 0.8) return [a[0], a[1], b[0], b[1]];
    }
  }
  return { run, randomRoom, GSIZE, W, H, WALLX, DY0, DY1, PLX, PLY, PLR, EXITX, R };
})();
if (typeof module !== 'undefined') module.exports = DOOR;
