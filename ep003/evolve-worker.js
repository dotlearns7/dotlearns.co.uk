// Evolves Nibbos on the hole course in the background so the page stays smooth.
importScripts("jumper.js");
let running = false, pop = null, r = null, gen = 0, cfg = null, bestEver = 0;
function step() {
  if (!running) return;
  const holes = Jumper.course(cfg.holes), fits = new Float64Array(pop.length); let bi = 0, bres = null;
  for (let i = 0; i < pop.length; i++) {
    const res = Jumper.simulate(pop[i], { seconds: 20, holes });
    fits[i] = res.best;
    if (i === 0 || fits[i] > fits[bi]) { bi = i; bres = res; }
  }
  bestEver = Math.max(bestEver, bres.best);
  postMessage({ type: "gen", gen: gen + 1, best: Array.from(pop[bi]), far: bres.best, cleared: Jumper.cleared(bres, holes), bestEver });
  pop = Jumper.nextGeneration(pop, fits, r, cfg.strength).kids; gen++;
  setTimeout(step, 0);
}
onmessage = (e) => {
  const m = e.data;
  if (m.type === "start") {
    cfg = m.cfg; r = Jumper.rng(cfg.seed); gen = 0; bestEver = 0;
    const base = new Float32Array(m.runner);
    pop = [new Float32Array(base)]; while (pop.length < cfg.N) pop.push(Jumper.mutate(base, r, 1));
    running = true; step();
  } else if (m.type === "pause") running = false;
  else if (m.type === "resume") { if (pop && !running) { running = true; step(); } }
};
