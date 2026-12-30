// Evolves pairs of Nibbos in the background so the page stays smooth (same rules as the video, smaller numbers).
importScripts("door.js");
let running = false, pop = null, gen = 0, cfg = null, seed = 1;
function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function gauss() { let u = 0, v = 0; while (u === 0) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * v); }
function step() {
  if (!running) return;
  const rooms = []; for (let i = 0; i < cfg.rooms; i++) rooms.push(DOOR.randomRoom(rnd));
  const sc = new Float64Array(pop.length); let one = 0, both = 0;
  for (let p = 0; p < pop.length; p++) {
    let s = 0;
    for (const st of rooms) {
      const r = DOOR.run(pop[p], st, cfg.delay, 40, false); s += r.score;
      if (r.exits >= 1) one++; if (r.exits === 2) both++;
    }
    sc[p] = s / rooms.length;
  }
  const order = Array.from(pop.keys()).sort((a, b) => sc[b] - sc[a]);
  const tot = pop.length * rooms.length;
  postMessage({ type: "gen", gen: gen + 1, one: (one - both) / tot, both: both / tot, best: Array.from(pop[order[0]]) });
  const par = order.slice(0, Math.max(2, Math.floor(pop.length / 5))).map((i) => pop[i]);
  const next = order.slice(0, Math.min(10, pop.length)).map((i) => Float64Array.from(pop[i]));
  while (next.length < pop.length) {
    const a = Float64Array.from(par[Math.floor(rnd() * par.length)]);
    if (rnd() < 0.3) { const b = par[Math.floor(rnd() * par.length)]; for (let i = 0; i < a.length; i++) if (rnd() < 0.5) a[i] = b[i]; }
    for (let i = 0; i < a.length; i++) if (rnd() < 0.15) a[i] += 0.35 * gauss();
    next.push(a);
  }
  pop = next; gen++; setTimeout(step, 0);
}
onmessage = (e) => {
  const m = e.data;
  if (m.type === "start") {
    cfg = m.cfg; seed = cfg.seed || 1; gen = 0; pop = [];
    for (let p = 0; p < cfg.N; p++) { const g = new Float64Array(DOOR.GSIZE); for (let i = 0; i < g.length; i++) g[i] = gauss(); pop.push(g); }
    running = true; step();
  } else if (m.type === "pause") running = false;
  else if (m.type === "resume") { if (pop && !running) { running = true; step(); } }
};
