// Experiment 003 lab: the real run, your own hole course, and your own jumpers.
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const cv = $("stage"), ctx = cv.getContext("2d");
  const W = cv.width, H = cv.height, GY = H * 0.68, SCALE = 140, FPS = 30, NN = 13;
  const C = { sky: "#2E6A59", floor: "#245748", deep: "#12302A", pit: "#0B211C", sage: "#94C4B2", bone: "#F6F3EA", leaf: "#C2F07A", coral: "#F2A07B" };
  let run = null, G = null, anim = null, mode = "watch";

  // ---------- drawing ----------
  function scene(camx, holes) {
    ctx.fillStyle = C.sky; ctx.fillRect(0, 0, W, H);
    const X = (x) => W * 0.42 + (x - camx) * SCALE;
    ctx.fillStyle = C.floor; ctx.fillRect(0, GY, W, H - GY);
    holes.PX.forEach((px, k) => {
      const a = X(px), b = X(px + holes.PW[k]); if (b < -20 || a > W + 20) return;
      ctx.fillStyle = C.pit; ctx.fillRect(a, GY, b - a, H - GY);
      ctx.fillStyle = C.bone; ctx.font = "600 20px Inter, sans-serif"; ctx.textAlign = "center";
      ctx.fillText(Math.round(holes.PW[k] * 100) + " cm", (a + b) / 2, GY + 44);
      ctx.strokeStyle = C.leaf; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a + 4, GY + 14); ctx.lineTo(b - 4, GY + 14); ctx.stroke();
    });
    ctx.strokeStyle = "rgba(148,196,178,.7)"; ctx.lineWidth = 2;
    let x0 = 0; ctx.beginPath();
    const edges = [[-1e9, holes.PX[0]]].concat(holes.PX.map((p, k) => [p + holes.PW[k], k + 1 < holes.PX.length ? holes.PX[k + 1] : 1e9]));
    edges.forEach(([a, b]) => { const xa = Math.max(-5, X(a)), xb = Math.min(W + 5, X(b)); if (xb > xa) { ctx.moveTo(xa, GY); ctx.lineTo(xb, GY); } });
    ctx.stroke();
    return X;
  }
  // The sim has no eyes, so the eye looks where he's travelling (as in the video).
  function eyeAngle(fr, n, f) {
    const a = Math.max(0, f - 6), b = Math.min(n - 1, f + 6); if (b <= a) return 0;
    let vx = (fr[(b * NN) * 2] - fr[(a * NN) * 2]) * 30 / (b - a), vy = (fr[(b * NN) * 2 + 1] - fr[(a * NN) * 2 + 1]) * 30 / (b - a);
    if (Math.hypot(vx, vy) < 0.25) { vx = 1; vy = 0; }
    if (vx < -0.25) { const t = Math.max(-0.87, Math.min(0.87, Math.atan2(vy, -vx))); return Math.PI - t; }
    return Math.max(-0.87, Math.min(0.87, Math.atan2(vy, Math.max(Math.abs(vx), 0.2))));
  }
  function nibbo(fr, n, f, X) {
    const P = (i) => [X(fr[(f * NN + i) * 2]), GY - fr[(f * NN + i) * 2 + 1] * SCALE];
    const lw = SCALE * 0.075; ctx.lineCap = "round"; ctx.lineWidth = lw;
    for (const [hip, knee, heel, toe] of [[5, 7, 9, 11], [6, 8, 10, 12]]) {
      ctx.strokeStyle = "#D2E3DA"; ctx.beginPath(); ctx.moveTo(...P(hip)); ctx.lineTo(...P(knee)); ctx.lineTo(...P(heel)); ctx.lineTo(...P(toe)); ctx.stroke();
      ctx.fillStyle = C.bone; for (const [nd, rr] of [[knee, .7], [heel, .95], [toe, .75]]) { ctx.beginPath(); ctx.arc(...P(nd), lw * rr, 0, 6.2832); ctx.fill(); }
    }
    const [cx, cy] = P(0), R = 0.36 * SCALE;
    ctx.fillStyle = C.bone; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = "rgba(18,48,42,.55)"; ctx.lineWidth = 2; ctx.stroke();
    const ang = eyeAngle(fr, n, f), ex = cx + Math.cos(ang) * R * 0.5, ey = cy - Math.sin(ang) * R * 0.5 - R * 0.12, er = R * 0.2;
    ctx.fillStyle = C.deep; ctx.beginPath(); ctx.arc(ex, ey, er, 0, 6.2832); ctx.fill();
    ctx.fillStyle = C.leaf; ctx.beginPath(); ctx.arc(ex + er * .15, ey - er * .1, er * .55, 0, 6.2832); ctx.fill();
  }
  function play(fr, n, holes, label, onDone) {
    if (anim) cancelAnimationFrame(anim.raf);
    let cam = fr[0]; const t0 = performance.now();
    $("hudk").textContent = label.k; $("hudv").textContent = label.v;
    const tick = (now) => {
      const f = Math.max(0, Math.min(n - 1, Math.floor((now - t0) / 1000 * FPS)));
      const x = fr[(f * NN) * 2]; cam += (x - cam) * 0.1;
      const X = scene(cam, holes); nibbo(fr, n, f, X);
      let rear = 1e9; for (let i = 0; i < NN; i++) rear = Math.min(rear, fr[(f * NN + i) * 2]);
      anim.far = Math.max(anim.far, rear);
      let k = 0; while (k < holes.PX.length && anim.far > holes.PX[k] + holes.PW[k]) k++;
      $("hudd").textContent = `${(f / FPS).toFixed(1)} s  ·  ${k} hole${k === 1 ? "" : "s"} cleared`;
      if (f < n - 1) anim.raf = requestAnimationFrame(tick); else { anim = null; onDone && onDone(); }
    };
    anim = { raf: requestAnimationFrame(tick), far: -1e9 };
  }
  function chart(cvs, series, mark, maxv) {
    const dpr = window.devicePixelRatio || 1, w = cvs.clientWidth, h = cvs.clientHeight;
    cvs.width = w * dpr; cvs.height = h * dpr; const c = cvs.getContext("2d"); c.scale(dpr, dpr); c.clearRect(0, 0, w, h);
    if (!series.length) return;
    const mx = maxv || Math.max(1, ...series), pad = 8;
    c.strokeStyle = "rgba(188,223,210,.35)"; c.lineWidth = 1; c.beginPath(); c.moveTo(pad, h - pad); c.lineTo(w - pad, h - pad); c.stroke();
    c.strokeStyle = C.leaf; c.lineWidth = 2.5; c.beginPath();
    series.forEach((v, i) => { const x = pad + (w - 2 * pad) * i / Math.max(1, series.length - 1), y = h - pad - (h - 2 * pad) * Math.max(0, v) / mx; i ? c.lineTo(x, y) : c.moveTo(x, y); });
    c.stroke();
    if (mark != null) { const x = pad + (w - 2 * pad) * mark / Math.max(1, series.length - 1), y = h - pad - (h - 2 * pad) * Math.max(0, series[mark]) / mx;
      c.fillStyle = C.bone; c.beginPath(); c.arc(x, y, 5, 0, 6.2832); c.fill(); }
  }

  // ---------- tabs ----------
  document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((x) => x.setAttribute("aria-selected", x === b));
    document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("on", p.id === "p-" + b.dataset.p));
    mode = b.dataset.p;
    if (mode === "watch") watch(cur);
    if (mode === "holes") runHoles();
  }));

  // ---------- 1. the real run (recorded replays, exactly as in the video) ----------
  let cur = "1";
  function trace(key) {
    const bin = atob(run.traces[key]), b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    const q = new Int16Array(b.buffer), fr = new Float32Array(q.length); for (let i = 0; i < q.length; i++) fr[i] = q[i] / 1000; return fr;
  }
  function watch(key) {
    cur = key; document.querySelectorAll("[data-g]").forEach((b) => b.classList.toggle("on", b.dataset.g === key));
    const lab = key === "runner" ? { k: "EPISODE 1", v: "The runner" } : { k: "GENERATION", v: key };
    chart($("chartW"), run.best_x, key === "runner" ? null : +key - 1, 25);
    play(trace(key), run.frames, Jumper.course(run.holes), lab);
  }

  // ---------- 2. change the holes (computed live in your browser) ----------
  const holeCfg = () => ({ first: 3, spacing: +$("sp").value, w0: +$("w0").value / 100, step: +$("st").value / 100, n: 10 });
  function holeLabels() { $("spl").textContent = (+$("sp").value).toFixed(1); $("w0l").textContent = $("w0").value; $("stl").textContent = $("st").value; $("hgl").textContent = $("hg").selectedOptions[0].text; }
  function genome(key) { if (key === "runner") return Jumper.decode(run.runner); const g = +key; return G.subarray((g - 1) * run.gsize, g * run.gsize); }
  function runHoles() {
    holeLabels();
    const holes = Jumper.course(holeCfg()), key = $("hg").value, g = genome(key);
    const res = Jumper.simulate(g, { seconds: 20, every: 12, holes });
    play(res.frames, res.n, holes, { k: key === "runner" ? "EPISODE 1" : "GENERATION", v: key === "runner" ? "The runner" : key }, () => {
      const k = Jumper.cleared(res, holes);
      $("holesRes").textContent = `${k} of 10 holes cleared on your course. Furthest point on his feet: ${res.best.toFixed(1)} m.`;
    });
  }
  ["sp", "w0", "st", "hg"].forEach((id) => { $(id).addEventListener("input", holeLabels); $(id).addEventListener("change", runHoles); });
  $("playH").addEventListener("click", runHoles);
  $("resetH").addEventListener("click", () => { $("sp").value = 3; $("w0").value = 40; $("st").value = 10; runHoles(); });

  // ---------- 3. evolve your own (from the runner, on the course set in tab 2) ----------
  let worker = null, mine = [], last = null, looping = false;
  ["N", "mut"].forEach((id) => $(id).addEventListener("input", () => { $("nl").textContent = $("N").value; $("ml").textContent = (+$("mut").value).toFixed(1); }));
  function loop() {
    if (!last || mode !== "evolve") { looping = false; return; }
    looping = true; const holes = Jumper.course(holeCfg());
    const res = Jumper.simulate(new Float32Array(last.best), { seconds: 20, every: 12, holes });
    play(res.frames, res.n, holes, { k: "YOUR GENERATION", v: last.gen }, () => setTimeout(loop, 400));
  }
  $("startE").addEventListener("click", () => {
    if (worker) worker.terminate();
    worker = new Worker("evolve-worker.js"); mine = []; last = null;
    worker.onmessage = (e) => {
      const m = e.data; mine.push(m.far); last = m;
      chart($("chartE"), mine, mine.length - 1);
      $("statusE").textContent = `Generation ${m.gen}: best got ${m.far.toFixed(1)} m on his feet and cleared ${m.cleared} hole${m.cleared === 1 ? "" : "s"}. Your best ever: ${m.bestEver.toFixed(1)} m.`;
      if (!looping) loop();
    };
    worker.postMessage({ type: "start", cfg: { N: +$("N").value, strength: +$("mut").value, seed: (Math.random() * 1e9) | 0, holes: holeCfg() }, runner: Array.from(Jumper.decode(run.runner)) });
    $("startE").textContent = "Start again"; $("pauseE").disabled = false; $("pauseE").textContent = "Pause";
  });
  $("pauseE").addEventListener("click", () => {
    if (!worker) return; const p = $("pauseE").textContent === "Resume";
    worker.postMessage({ type: p ? "resume" : "pause" }); $("pauseE").textContent = p ? "Pause" : "Resume";
  });

  // ---------- load ----------
  fetch("run3.json").then((r) => r.json()).then((j) => {
    run = j; G = Jumper.decode(j.genomes);
    const sel = $("hg"), row = $("gens");
    [["runner", "The runner"]].concat(j.record_gens.map((g) => [String(g), "Gen " + g])).forEach(([v, t]) => {
      const o = document.createElement("option"); o.value = v; o.textContent = t; sel.appendChild(o);
      const b = document.createElement("button"); b.className = "btn ghost"; b.dataset.g = v; b.textContent = t; b.addEventListener("click", () => watch(v)); row.appendChild(b);
    });
    sel.value = "450"; watch("runner");
  });
  window.addEventListener("resize", () => { if (run && mode === "watch") chart($("chartW"), run.best_x, cur === "runner" ? null : +cur - 1, 25); if (mine.length) chart($("chartE"), mine, mine.length - 1); });
})();
