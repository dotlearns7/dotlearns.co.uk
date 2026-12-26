// Nibbo on the hole course: physics + brain + evolution. A direct port of the simulation used to make Experiment 003.
// Runs in the page and in a Web Worker. All rights reserved, Dotlearns.
(function (root) {
  "use strict";
  const NN = 13, NS = 29, NIN = 11, NHID = 8, NOUT = 4;
  const GSIZE = 1 + NIN * NHID + NHID * NOUT;
  const X0 = [0.00, 0.35, 0.175, -0.175, -0.35, -0.175, 0.175, -0.02, 0.33, -0.20, 0.15, -0.02, 0.33];
  const Y0 = [1.05, 1.05, 1.353, 1.353, 1.05, 0.747, 0.747, 0.42, 0.42, 0.00, 0.00, 0.00, 0.00];
  const MASS = [3.0, .35, .35, .35, .35, .35, .35, .4, .4, .25, .25, .15, .15];
  const FRIC = [.3, .3, .3, .3, .3, .3, .3, .3, .3, 1.0, 1.0, 1.0, 1.0];
  const SI = [0,0,0,0,0,0, 1,2,3,4,5,6, 1,2,3, 5,7, 6,8, 9,10, 0,0, 5,6, 3,1, 7,8];
  const SJ = [1,2,3,4,5,6, 2,3,4,5,6,1, 4,5,6, 7,9, 8,10, 11,12, 7,8, 9,10, 5,6, 11,12];
  const SK = [3000,3000,3000,3000,3000,3000, 3000,3000,3000,3000,3000,3000, 3000,3000,3000,
              2500,2500, 2500,2500, 2500,2500, 1600,1600, 1600,1600, 3000,3000, 2500,2500];
  const SM = [-1,-1,-1,-1,-1,-1, -1,-1,-1,-1,-1,-1, -1,-1,-1, -1,-1, -1,-1, -1,-1, 0,1, 2,3, -1,-1, -1,-1];

  /** The course: n holes, the first `first` m from the start, then every `spacing` m; widths w0, w0+step, ... */
  function course(c) {
    c = Object.assign({ first: 3, spacing: 3, w0: 0.4, step: 0.1, n: 10 }, c || {});
    const PX = [], PW = [];
    for (let k = 0; k < c.n; k++) { PX.push(c.first + c.spacing * k); PW.push(Math.max(0.05, c.w0 + c.step * k)); }
    return { PX, PW };
  }

  /** Simulate one Nibbo. opts: {seconds, every, holes:{PX,PW}} -> {dist, upright, best, frames, n} */
  function simulate(g, opts) {
    opts = opts || {};
    const seconds = opts.seconds || 20, every = opts.every || 0, H = opts.holes || course();
    const PX = H.PX, PW = H.PW, NP = PX.length;
    const inPit = (xx) => { for (let k = 0; k < NP; k++) if (xx > PX[k] && xx < PX[k] + PW[k]) return k; return -1; };
    const x = X0.slice(), y = Y0.slice(), vx = new Array(NN).fill(0), vy = new Array(NN).fill(0);
    const rest = new Array(NS), cur = new Array(NS);
    for (let s = 0; s < NS; s++) { rest[s] = Math.hypot(X0[SI[s]] - X0[SJ[s]], Y0[SI[s]] - Y0[SJ[s]]); cur[s] = rest[s]; }
    const dt = 1 / 360, damp = 18, VMAX = 2, FMAX = 180, grav = -9.8;
    const omega = g[0], out = [0, 0, 0, 0], h = new Array(NHID), inp = new Array(NIN);
    const fx = new Array(NN), fy = new Array(NN);
    const steps = Math.floor(seconds / dt);
    const frames = every ? new Float32Array((Math.floor(steps / every) + 1) * NN * 2) : null;
    let f = 0, upright = 0, best = 0;
    for (let st = 0; st < steps; st++) {
      const t = st * dt;
      if (st % 12 === 0) {
        const ang = Math.atan2(y[1] - y[4], x[1] - x[4]);
        inp[0] = Math.sin(omega * t); inp[1] = Math.cos(omega * t);
        inp[2] = (y[9] <= 0.002 || y[11] <= 0.002) ? 1 : 0; inp[3] = (y[10] <= 0.002 || y[12] <= 0.002) ? 1 : 0;
        inp[4] = Math.sin(ang); inp[5] = Math.cos(ang); inp[6] = y[0] - 1.0; inp[7] = vx[0] * 0.3; inp[8] = 1.0; inp[9] = 0; inp[10] = 0;
        for (let k = 0; k < NP; k++) if (PX[k] + PW[k] > x[0] - 0.2) { let gp = PX[k] - x[0]; if (gp < 0) gp = 0; if (gp > 4) gp = 4; inp[9] = gp / 4; inp[10] = PW[k]; break; }
        for (let j = 0; j < NHID; j++) { let a = 0; for (let i = 0; i < NIN; i++) a += inp[i] * g[1 + i * NHID + j]; h[j] = Math.tanh(a); }
        for (let o = 0; o < NOUT; o++) { let a = 0; for (let j = 0; j < NHID; j++) a += h[j] * g[1 + NIN * NHID + j * NOUT + o]; out[o] = Math.tanh(a); }
      }
      fx.fill(0); fy.fill(0);
      for (let s = 0; s < NS; s++) {
        const i = SI[s], j = SJ[s];
        const dx = x[j] - x[i], dy = y[j] - y[i], d = Math.hypot(dx, dy) + 1e-9, ux = dx / d, uy = dy / d;
        const rv = (vx[j] - vx[i]) * ux + (vy[j] - vy[i]) * uy;
        let F;
        if (SM[s] >= 0) {
          const want = rest[s] * (1 + 0.35 * out[SM[s]]), stp = VMAX * rest[s] * dt;
          if (want > cur[s] + stp) cur[s] += stp; else if (want < cur[s] - stp) cur[s] -= stp; else cur[s] = want;
          F = SK[s] * (d - cur[s]); if (F > FMAX) F = FMAX; if (F < -FMAX) F = -FMAX;
          F += 4 * rv;
        } else F = SK[s] * (d - rest[s]) + damp * rv;
        fx[i] += F * ux; fy[i] += F * uy; fx[j] -= F * ux; fy[j] -= F * uy;
      }
      for (let i = 0; i < NN; i++) {
        vx[i] += fx[i] / MASS[i] * dt; vy[i] += (fy[i] / MASS[i] + grav) * dt;
        vx[i] *= (1 - 0.1 * dt); vy[i] *= (1 - 0.1 * dt);
        x[i] += vx[i] * dt; y[i] += vy[i] * dt;
        const pk = inPit(x[i]);
        if (y[i] < 0 && pk >= 0) {
          if (y[i] < -0.02) {
            if (x[i] < PX[pk] + 0.01) { x[i] = PX[pk] + 0.01; if (vx[i] < 0) vx[i] = 0; }
            if (x[i] > PX[pk] + PW[pk] - 0.01) { x[i] = PX[pk] + PW[pk] - 0.01; if (vx[i] > 0) vx[i] = 0; }
          }
          if (y[i] < -2.0) { y[i] = -2.0; vy[i] = 0; vx[i] = 0; }
        } else if (y[i] < 0 && y[i] > -0.05) {
          const jn = vy[i] < 0 ? -vy[i] : 0;
          y[i] = 0; vy[i] = vy[i] < 0 ? -0.05 * vy[i] : vy[i];
          const dv = (0.1 + 1.1 * FRIC[i]) * jn;
          if (Math.abs(vx[i]) <= dv) vx[i] = 0; else vx[i] -= (vx[i] > 0 ? dv : -dv);
        }
        if (!isFinite(x[i]) || Math.abs(vx[i]) > 40 || Math.abs(vy[i]) > 40) return { dist: -5, upright: 0, best: 0, frames, n: f };
      }
      if (y[0] > 0.75) { upright += dt; if (x[0] > best) best = x[0]; }
      if (frames && st % every === 0) {
        for (let i = 0; i < NN; i++) { frames[(f * NN + i) * 2] = x[i]; frames[(f * NN + i) * 2 + 1] = y[i]; }
        f++;
      }
    }
    return { dist: x[0] - X0[0], upright: upright / seconds, best, frames, n: f };
  }

  /** How many holes were cleared: the whole body got past the hole while he was still on his feet somewhere beyond it. */
  function cleared(res, holes) { let n = 0; for (let k = 0; k < holes.PX.length; k++) { if (res.best > holes.PX[k] + holes.PW[k] + 0.3) n++; else break; } return n; }

  // ---- evolution (same rules as the video: top 20% breed, 10 kept unchanged, 30% mix two parents) ----
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }
  function gauss(r) { let u = 0, v = 0; while (u === 0) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function mutate(g, r, strength) {
    const c = new Float32Array(g); c[0] = Math.min(14, Math.max(0.5, c[0] + gauss(r) * 0.25 * strength));
    for (let i = 1; i < GSIZE; i++) if (r() < 0.15) c[i] += gauss(r) * 0.3 * strength;
    return c;
  }
  function nextGeneration(pop, fits, r, strength) {
    const N = pop.length, order = [...fits.keys()].sort((a, b) => fits[b] - fits[a]);
    const elite = Math.max(2, Math.floor(N / 5)), keep = Math.min(10, Math.max(1, Math.floor(N / 20)));
    const kids = [];
    for (let k = 0; k < keep; k++) kids.push(new Float32Array(pop[order[k]]));
    while (kids.length < N) {
      let a = pop[order[Math.floor(r() * elite)]];
      if (r() < 0.3) { const b = pop[order[Math.floor(r() * elite)]]; a = new Float32Array(a); for (let i = 0; i < GSIZE; i++) if (r() < 0.5) a[i] = b[i]; }
      kids.push(mutate(a, r, strength));
    }
    return { kids, best: order[0] };
  }
  function decode(b64) { const bin = atob(b64), bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); return new Float32Array(bytes.buffer); }

  root.Jumper = { NN, GSIZE, course, simulate, cleared, rng, mutate, nextGeneration, decode };
})(typeof self !== "undefined" ? self : globalThis);
