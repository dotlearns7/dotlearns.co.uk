// Experiment 001 lab: replay the real run, evolve your own, change the world.
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const cv = $("stage"), ctx = cv.getContext("2d");
  const W = cv.width, H = cv.height, GY = H * 0.78, SCALE = 150, FPS = 30, EVERY = 12; // 360 Hz / 12 = 30 fps
  let run = null, genomes = null, anim = null, mode = "watch";

  // ---------- playback ----------
  function play(genome, opts, label, onDone) {
    if (anim) cancelAnimationFrame(anim.raf);
    const res = Nibbo.simulate(genome, Object.assign({ seconds: 15, every: EVERY }, opts));
    const n = res.n, fr = res.frames, flagX = opts && opts.flag;
    let f = 0, cam = fr[0], t0 = performance.now();
    $("hudk").textContent = label.k; $("hudv").textContent = label.v;
    const tick = (now) => {
      f = Math.max(0, Math.min(n - 1, Math.floor((now - t0) / 1000 * FPS)));
      const x = fr[(f * Nibbo.NN) * 2];
      cam += (x - cam) * 0.12;
      Draw.ground(ctx, W, H, GY, cam, SCALE);
      if (flagX != null) Draw.flag(ctx, W * .5 + (flagX - cam) * SCALE, GY, SCALE, x >= flagX, now / 1000);
      Draw.nibbo(ctx, fr, f, W, GY, cam, SCALE);
      $("hudd").textContent = `${Math.max(0, x).toFixed(1)} m  ·  ${(f / FPS).toFixed(1)} s`;
      if (f < n - 1) anim.raf = requestAnimationFrame(tick); else { anim = null; onDone && onDone(res); }
    };
    anim = { raf: requestAnimationFrame(tick) };
    return res;
  }
  const genome = (g) => genomes.subarray((g - 1) * run.gsize, g * run.gsize);

  // ---------- tabs ----------
  document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((x) => x.setAttribute("aria-selected", x === b));
    document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("on", p.id === "p-" + b.dataset.p));
    mode = b.dataset.p;
    if (mode === "watch") showGen(+$("gen").value);
    if (mode === "world") runWorld();
  }));

  // ---------- 1. the real run ----------
  function showGen(g) {
    $("genlbl").textContent = g;
    Draw.chart($("chartW"), run.dist, g - 1);
    play(genome(g), { flag: 20 }, { k: "GENERATION", v: g });
  }
  $("gen").addEventListener("input", (e) => { $("genlbl").textContent = e.target.value; Draw.chart($("chartW"), run.dist, e.target.value - 1); });
  $("gen").addEventListener("change", (e) => showGen(+e.target.value));
  $("playW").addEventListener("click", () => showGen(+$("gen").value));
  document.querySelectorAll("[data-jump]").forEach((b) => b.addEventListener("click", () => { $("gen").value = b.dataset.jump; showGen(+b.dataset.jump); }));

  // ---------- 2. evolve your own ----------
  let worker = null, mine = [], lastBest = null, playingMine = false;
  const cfg = () => ({ N: +$("N").value, strength: +$("mut").value, fallPower: +$("fall").value, seed: (Math.random() * 1e9) | 0 });
  ["N", "mut", "fall"].forEach((id) => $(id).addEventListener("input", () => {
    $("nl").textContent = $("N").value; $("ml").textContent = (+$("mut").value).toFixed(1); $("fl").textContent = $("fall").value;
    if (worker) worker.postMessage({ type: "config", cfg: { strength: +$("mut").value, fallPower: +$("fall").value } });
  }));
  function replayMine() {
    if (!lastBest || mode !== "evolve") { playingMine = false; return; }
    playingMine = true;
    play(new Float32Array(lastBest.best), { flag: 20 }, { k: "YOUR GENERATION", v: lastBest.gen }, () => setTimeout(replayMine, 400));
  }
  $("startE").addEventListener("click", () => {
    if (worker) worker.terminate();
    worker = new Worker("evolve-worker.js"); mine = []; lastBest = null;
    worker.onmessage = (e) => {
      const m = e.data; mine.push(Math.max(0, m.dist)); lastBest = m;
      Draw.chart($("chartE"), mine, mine.length - 1);
      $("statusE").textContent = `Generation ${m.gen}: best ${m.dist.toFixed(1)} m, upright ${(m.upright * 100).toFixed(0)}% of the time. Your best ever: ${m.bestEver.toFixed(1)} m.`;
      if (!playingMine) replayMine();
    };
    worker.postMessage({ type: "start", cfg: cfg() });
    $("startE").textContent = "Start again"; $("pauseE").disabled = false; $("pauseE").textContent = "Pause";
  });
  $("pauseE").addEventListener("click", () => {
    if (!worker) return;
    const paused = $("pauseE").textContent === "Resume";
    worker.postMessage({ type: paused ? "resume" : "pause" });
    $("pauseE").textContent = paused ? "Pause" : "Resume";
  });

  // ---------- 3. change the world ----------
  const presets = { moon: [1.6, 1], mars: [3.7, 1], ice: [9.8, 0.15], earth: [9.8, 1] };
  function worldLabels() { $("wgl").textContent = $("wgen").value; $("gl").textContent = (+$("grav").value).toFixed(1); $("ggl").textContent = Math.round($("grip").value * 100) + "%"; }
  function runWorld() {
    worldLabels();
    const g = +$("wgen").value, opts = { gravity: +$("grav").value, grip: +$("grip").value, flag: 20 };
    const earth = Nibbo.simulate(genome(g), { seconds: 15 });
    play(genome(g), opts, { k: "GENERATION", v: g }, (res) => {
      $("worldRes").textContent = `Here: ${Math.max(0, res.dist).toFixed(1)} m, upright ${(res.upright * 100).toFixed(0)}% of the time. On Earth the same Nibbo goes ${earth.dist.toFixed(1)} m.`;
    });
  }
  ["wgen", "grav", "grip"].forEach((id) => { $(id).addEventListener("input", worldLabels); $(id).addEventListener("change", runWorld); });
  $("playX").addEventListener("click", runWorld);
  document.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => {
    const [gv, gr] = presets[b.dataset.preset]; $("grav").value = gv; $("grip").value = gr; runWorld();
  }));

  // ---------- load the real run ----------
  fetch("run1.json").then((r) => r.json()).then((j) => {
    run = j;
    const bin = atob(j.genomes), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    genomes = new Float32Array(bytes.buffer);
    showGen(1);
  });
  window.addEventListener("resize", () => { if (run && mode === "watch") Draw.chart($("chartW"), run.dist, +$("gen").value - 1); if (mine.length) Draw.chart($("chartE"), mine, mine.length - 1); });
})();
