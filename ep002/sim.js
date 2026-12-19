/* Dotlearns EP002 · hider vs hunter. A line-by-line port of the C simulation used for the video.
   © 2026 Dotlearns. All rights reserved. */
(function (root) {
  const AW = 24, AH = 14, BR = 0.35, TAG = 0.8, DT = 0.05, STEPS = 600;
  const NIN = 19, NHID = 12, NOUT = 4, NW = NIN * NHID + NHID * NOUT;
  const WALLS = [[4, 3, 3, 1], [4, 9.5, 1, 3], [10.5, 5.5, 3, 3], [17, 1.5, 1, 4], [16, 9, 3, 1], [8, 11.2, 4, 0.8], [20.5, 5, 1, 3]];
  const SPX = [1.5, 1.5, 2.0, 8.5, 12.0, 22.5, 22.5, 22.0, 15.0, 7.0, 14.0, 19.0];
  const SPY = [1.5, 12.5, 7.0, 1.2, 12.8, 1.5, 12.5, 7.0, 7.0, 7.2, 1.2, 12.6];
  const RA = [0, 0.785, -0.785, 1.571, -1.571, 2.356, -2.356, 3.1416];
  const DEFAULTS = { hSpeed: 2.8, kSpeed: 2.8, hTurn: 4.0, kTurn: 3.0, hFov: 3.1416, kFov: 1.2217, range: 12 };

  function rayBox(ox, oy, dx, dy, x0, y0, x1, y1) {
    let tmin = -1e9, tmax = 1e9;
    if (Math.abs(dx) < 1e-9) { if (ox < x0 || ox > x1) return 1e9; }
    else { let a = (x0 - ox) / dx, b = (x1 - ox) / dx; if (a > b) { const t = a; a = b; b = t; } if (a > tmin) tmin = a; if (b < tmax) tmax = b; }
    if (Math.abs(dy) < 1e-9) { if (oy < y0 || oy > y1) return 1e9; }
    else { let a = (y0 - oy) / dy, b = (y1 - oy) / dy; if (a > b) { const t = a; a = b; b = t; } if (a > tmin) tmin = a; if (b < tmax) tmax = b; }
    if (tmax < tmin || tmax < 0) return 1e9;
    return tmin > 0 ? tmin : 0;
  }
  function cast(ox, oy, dx, dy) {
    let t = 1e9;
    if (dx > 1e-9) t = Math.min(t, (AW - ox) / dx); else if (dx < -1e-9) t = Math.min(t, -ox / dx);
    if (dy > 1e-9) t = Math.min(t, (AH - oy) / dy); else if (dy < -1e-9) t = Math.min(t, -oy / dy);
    for (const w of WALLS) { const s = rayBox(ox, oy, dx, dy, w[0], w[1], w[0] + w[2], w[1] + w[3]); if (s < t) t = s; }
    return t;
  }
  function los(ax, ay, bx, by) {
    let dx = bx - ax, dy = by - ay; const L = Math.hypot(dx, dy); if (L < 1e-6) return true;
    dx /= L; dy /= L;
    for (const w of WALLS) if (rayBox(ax, ay, dx, dy, w[0], w[1], w[0] + w[2], w[1] + w[3]) < L) return false;
    return true;
  }
  function wrap(a) { while (a > 3.14159) a -= 6.28318; while (a < -3.14159) a += 6.28318; return a; }
  function sees(a, b, fov, range) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > range) return false;
    if (Math.abs(wrap(Math.atan2(dy, dx) - a.h)) > fov) return false;
    return los(a.x, a.y, b.x, b.y);
  }
  function pushOut(a) {
    if (a.x < BR) a.x = BR; if (a.x > AW - BR) a.x = AW - BR;
    if (a.y < BR) a.y = BR; if (a.y > AH - BR) a.y = AH - BR;
    for (const w of WALLS) {
      const cx = Math.max(w[0], Math.min(a.x, w[0] + w[2])), cy = Math.max(w[1], Math.min(a.y, w[1] + w[3]));
      const dx = a.x - cx, dy = a.y - cy, d2 = dx * dx + dy * dy;
      if (d2 < BR * BR) {
        if (d2 < 1e-10) { a.x = w[0] - BR; continue; }
        const d = Math.sqrt(d2); a.x = cx + dx / d * BR; a.y = cy + dy / d * BR;
      }
    }
  }
  function brain(w, off, inp, out, hid) {
    for (let j = 0; j < NHID; j++) { let s = 0; const r = off + j * NIN; for (let i = 0; i < NIN; i++) s += w[r + i] * inp[i]; hid[j] = Math.tanh(s); }
    const w2 = off + NIN * NHID;
    for (let k = 0; k < NOUT; k++) { let s = 0; const r = w2 + k * NHID; for (let j = 0; j < NHID; j++) s += w[r + j] * hid[j]; out[k] = Math.tanh(s); }
  }
  function sense(a, o, seen, vmax, range, inp) {
    for (let r = 0; r < 8; r++) { const d = cast(a.x, a.y, Math.cos(a.h + RA[r]), Math.sin(a.h + RA[r])); inp[r] = 1 - Math.min(d, 6) / 6; }
    inp[8] = seen ? 1 : 0;
    if (seen) { a.lsx = o.x; a.lsy = o.y; a.ts = 0; a.ever = true; } else a.ts += DT;
    if (seen) { const dx = o.x - a.x, dy = o.y - a.y, an = Math.atan2(dy, dx) - a.h; inp[9] = Math.sin(an); inp[10] = Math.cos(an); inp[11] = Math.hypot(dx, dy) / range; }
    else { inp[9] = inp[10] = inp[11] = 0; }
    if (a.ever) { const dx = a.lsx - a.x, dy = a.lsy - a.y, an = Math.atan2(dy, dx) - a.h; inp[12] = Math.sin(an); inp[13] = Math.cos(an); inp[14] = Math.min(a.ts / 10, 1); }
    else { inp[12] = inp[13] = 0; inp[14] = 1; }
    inp[15] = a.v / vmax; inp[16] = a.m1; inp[17] = a.m2; inp[18] = 1;
  }
  function act(a, out, vmax, tmax) {
    a.h += out[0] * tmax * DT;
    const target = (out[1] + 1) * 0.5 * vmax;
    let dv = target - a.v; const lim = 6 * DT; if (dv > lim) dv = lim; if (dv < -lim) dv = -lim; a.v += dv;
    a.x += Math.cos(a.h) * a.v * DT; a.y += Math.sin(a.h) * a.v * DT; pushOut(a);
    a.m1 = out[2]; a.m2 = out[3];
  }
  function agent(x, y, h) { return { x, y, h, v: 0, m1: 0, m2: 0, lsx: 0, lsy: 0, ts: 0, ever: false }; }
  function start(cfg) {
    const sh = cfg % 12; let sk = (cfg * 7 + 5) % 12;
    if (sk === sh) sk = (sk + 6) % 12;
    if (Math.hypot(SPX[sh] - SPX[sk], SPY[sh] - SPY[sk]) < 9) sk = (sh + 6) % 12;
    return [agent(SPX[sh], SPY[sh], cfg * 1.7), agent(SPX[sk], SPY[sk], cfg * 2.3 + 1)];
  }
  /* play one match. W: Float32Array of all weights; hOff/kOff: offsets of the two brains.
     Returns {t, caught, seen, trace(optional Float32Array 8 per step)} */
  function play(W, hOff, kOff, cfg, P, wantTrace) {
    P = Object.assign({}, DEFAULTS, P || {});
    const [A, K] = start(cfg);
    const iA = new Float32Array(NIN), iK = new Float32Array(NIN), oA = new Float32Array(NOUT), oK = new Float32Array(NOUT), hid = new Float32Array(NHID);
    const tr = wantTrace ? new Float32Array(STEPS * 8).fill(-1) : null;
    let seenK = 0;
    for (let s = 0; s < STEPS; s++) {
      const aS = sees(A, K, P.hFov, P.range), kS = sees(K, A, P.kFov, P.range);
      seenK += kS ? 1 : 0;
      sense(A, K, aS, P.hSpeed, P.range, iA); sense(K, A, kS, P.kSpeed, P.range, iK);
      brain(W, hOff, iA, oA, hid); brain(W, kOff, iK, oK, hid);
      act(A, oA, P.hSpeed, P.hTurn); act(K, oK, P.kSpeed, P.kTurn);
      if (tr) { const o = s * 8; tr[o] = A.x; tr[o + 1] = A.y; tr[o + 2] = A.h; tr[o + 3] = K.x; tr[o + 4] = K.y; tr[o + 5] = K.h; tr[o + 6] = aS ? 1 : 0; tr[o + 7] = kS ? 1 : 0; }
      if (Math.hypot(A.x - K.x, A.y - K.y) < TAG) return { t: (s + 1) * DT, caught: true, seen: seenK / (s + 1), steps: s + 1, trace: tr };
    }
    return { t: STEPS * DT, caught: false, seen: seenK / STEPS, steps: STEPS, trace: tr };
  }
  const offsets = (gen, role) => ((gen - 1) * 2 + role) * NW;   // role 0 hider, 1 hunter
  function decodeF16(buf) {
    const u = new Uint16Array(buf), f = new Float32Array(u.length);
    for (let i = 0; i < u.length; i++) {
      const h = u[i], s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 31, m = h & 1023;
      f[i] = e === 0 ? s * m * 5.960464477539063e-8 : e === 31 ? (m ? NaN : s * Infinity) : s * (1 + m / 1024) * Math.pow(2, e - 15);
    }
    return f;
  }
  root.HideSim = { AW, AH, BR, TAG, DT, STEPS, NW, WALLS, DEFAULTS, cast, los, play, offsets, decodeF16 };
})(typeof window !== 'undefined' ? window : globalThis);
