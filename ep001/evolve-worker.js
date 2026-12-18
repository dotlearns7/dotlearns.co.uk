// Evolves Nibbos in the background so the page stays smooth.
importScripts("../js/nibbo.js");
let running = false, pop = null, r = null, gen = 0, cfg = null, bestEver = -1e9;

function step() {
  if (!running) return;
  const fits = new Float64Array(pop.length); let bi = 0, bres = null;
  const dists = [];
  for (let i = 0; i < pop.length; i++) {
    const res = Nibbo.simulate(pop[i], { seconds: 15 });
    fits[i] = Nibbo.score(res, cfg.fallPower); dists.push(res.dist);
    if (fits[i] > fits[bi] || i === 0) { bi = i; bres = res; }
  }
  const best = pop[bi];
  bestEver = Math.max(bestEver, bres.dist);
  dists.sort((a, b) => a - b);
  postMessage({ type: "gen", gen: gen + 1, best: Array.from(best), dist: bres.dist, upright: bres.upright,
                median: dists[Math.floor(dists.length / 2)], bestEver });
  const nx = Nibbo.nextGeneration(pop, fits, r, cfg.strength);
  pop = nx.kids; gen++;
  setTimeout(step, 0);
}

onmessage = (e) => {
  const m = e.data;
  if (m.type === "start") {
    cfg = m.cfg; r = Nibbo.rng(cfg.seed); gen = 0; bestEver = -1e9;
    pop = []; for (let i = 0; i < cfg.N; i++) pop.push(Nibbo.randomGenome(r));
    running = true; step();
  } else if (m.type === "pause") running = false;
  else if (m.type === "resume") { if (pop && !running) { running = true; step(); } }
  else if (m.type === "config") { cfg = Object.assign(cfg || {}, m.cfg); }
};
