// Experiment 005 lab: hold the door, break the rule, evolve your own pairs.
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const cv = $("stage"), ctx = cv.getContext("2d");
  const W = cv.width, H = cv.height, S = 150, OX = (W - 10 * S) / 2, OY = (H - 6 * S) / 2 + 20;
  const C = { bg: "#2E6A59", floor: "#357564", grid: "rgba(79,140,121,.35)", shade: "#4F8C79", deep: "#12302A", sage: "#94C4B2", bone: "#F6F3EA", leaf: "#C2F07A", coral: "#F2A07B" };
  const X = (x) => OX + x * S, Y = (y) => OY + (6 - y) * S;
  let J = null, room = DOOR.randomRoom(), placing = 0, anim = null, mode = "hold", evoBest = null;

  // ---------- drawing ----------
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function dot(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); }
  function drawRoom(fr) {
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    rr(X(0), Y(6), 10 * S, 6 * S, 22); ctx.fillStyle = C.floor; ctx.fill();
    ctx.save(); rr(X(0), Y(6), 10 * S, 6 * S, 22); ctx.clip();
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
    for (let i = 1; i < 10; i++) { ctx.beginPath(); ctx.moveTo(X(i), Y(6)); ctx.lineTo(X(i), Y(0)); ctx.stroke(); }
    for (let j = 1; j < 6; j++) { ctx.beginPath(); ctx.moveTo(X(0), Y(j)); ctx.lineTo(X(10), Y(j)); ctx.stroke(); }
    ctx.fillStyle = "rgba(79,140,121,.55)"; ctx.fillRect(X(DOOR.EXITX), Y(6), X(10) - X(DOOR.EXITX), 6 * S); ctx.restore();
    ctx.setLineDash([12, 10]); ctx.strokeStyle = C.leaf; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X(DOOR.EXITX), Y(6) + 8); ctx.lineTo(X(DOOR.EXITX), Y(0) - 8); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = C.leaf; ctx.font = "800 44px Inter, sans-serif"; ctx.textAlign = "center"; ctx.fillText("OUT", (X(DOOR.EXITX) + X(10)) / 2, Y(3) + 16);
    const pressed = fr ? fr[9] > 0.5 : false, open = fr ? fr[8] > 0.5 : false;
    dot(X(DOOR.PLX), Y(DOOR.PLY), DOOR.PLR * S, C.deep); dot(X(DOOR.PLX), Y(DOOR.PLY), DOOR.PLR * S * 0.8, pressed ? C.leaf : "rgba(148,196,178,.6)");
    const t = 22; ctx.fillStyle = C.deep;
    rr(X(7) - t / 2, Y(6), t, Y(DOOR.DY1) - Y(6), 6); ctx.fill(); rr(X(7) - t / 2, Y(DOOR.DY0), t, Y(0) - Y(DOOR.DY0), 6); ctx.fill();
    if (!open) { ctx.fillStyle = C.coral; rr(X(7) - t * 0.4, Y(DOOR.DY1), t * 0.8, Y(DOOR.DY0) - Y(DOOR.DY1), 5); ctx.fill(); }
  }
  function nibbo(x, y, a, ring, tag) {
    const px = X(x), py = Y(y), R = 0.27 * S, h = -a;
    dot(px + 3, py + 6, R, "rgba(18,48,42,.3)"); dot(px, py, R, C.bone);
    const ex = px + Math.cos(h) * R * 0.52, ey = py + Math.sin(h) * R * 0.52;
    dot(ex, ey, R * 0.34, C.leaf); dot(ex + Math.cos(h) * R * 0.1, ey + Math.sin(h) * R * 0.1, R * 0.17, C.deep);
    if (ring) { ctx.strokeStyle = ring; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(px, py, R * 1.45, 0, 6.2832); ctx.stroke(); }
    if (tag) { ctx.font = "700 22px Inter, sans-serif"; ctx.textAlign = "center"; const w = ctx.measureText(tag).width + 26;
      rr(px - w / 2, py - R * 2.4 - 24, w, 36, 18); ctx.fillStyle = "#245748"; ctx.fill(); ctx.fillStyle = C.bone; ctx.fillText(tag, px, py - R * 2.4); }
  }
  function drawStart() {
    drawRoom(null);
    nibbo(room[0], room[1], 0, null, "A"); nibbo(room[2], room[3], 0, null, "B");
    $("hudk").textContent = mode === "rule" ? "BREAK THE RULE" : "READY"; $("hudv").textContent = "0.0 s"; $("hudd").textContent = placing ? "click to place B" : "";
  }
  function play(res, onDone, label) {
    if (anim) cancelAnimationFrame(anim);
    const fr = res.frames, n = fr.length, t0 = performance.now(), hold = res.plate[0] >= res.plate[1] ? 0 : 1, stays = res.exits === 1 ? (res.tout[0] < 0 ? 0 : 1) : -1;
    const tick = (now) => {
      const f = Math.max(0, Math.min(n - 1, Math.floor((now - t0) / 1000 * 10 * 1.5)));
      const q = fr[f]; drawRoom(q);
      for (let i = 0; i < 2; i++) {
        if (q[i * 4 + 3] > 0.5) continue;
        const isFirst = res.first[i] >= 0 && res.first[i] <= (f + 1) * 0.1 && (res.first[1 - i] < 0 || res.first[i] <= res.first[1 - i]);
        const onNow = Math.hypot(q[i * 4] - DOOR.PLX, q[i * 4 + 1] - DOOR.PLY) < DOOR.PLR + 0.1;
        nibbo(q[i * 4], q[i * 4 + 1], q[i * 4 + 2], isFirst ? C.coral : null, isFirst && onNow ? "1st on the button" : null);
      }
      $("hudk").textContent = label || "TIME"; $("hudv").textContent = ((f + 1) * 0.1).toFixed(1) + " s";
      $("hudd").textContent = q[8] > 0.5 ? (q[9] > 0.5 ? "door open: someone's on the button" : "door open: shutting soon") : "door shut";
      if (f < n - 1) anim = requestAnimationFrame(tick); else { anim = null; onDone && onDone(); }
    };
    anim = requestAnimationFrame(tick);
  }
  function verdict(res) {
    if (res.exits === 2) return "Both got out. Nobody was left behind.";
    if (res.exits === 0) return "Neither got out this time.";
    const left = res.tout[0] < 0 ? 0 : 1, f = res.first;
    const firstIs = f[0] < 0 ? 1 : f[1] < 0 ? 0 : (f[0] <= f[1] ? 0 : 1);
    return `${"AB"[1 - left]} got out. ${"AB"[left]} stayed behind` + (f[left] >= 0 ? (firstIs === left ? ", and was first to the button." : ", but was NOT the first to the button!") : ", without ever touching the button.");
  }

  // ---------- hold the door ----------
  function runHold() {
    const g = J.genomes[$("who").value], d = +$("delay").value;
    const res = DOOR.run(g, room, d, 40, true);
    $("res").textContent = "Running…";
    play(res, () => { $("res").textContent = verdict(res); }, "DOOR WAITS " + d.toFixed(2).replace(/0$/, "") + " s");
  }
  const DEF = { d0: 0, d26: 2.6, d30: 3, d50: 5, stub: 2.6 };
  $("who").onchange = () => { const d = DEF[$("who").value]; $("delay").value = d; $("dl").textContent = d.toFixed(2).replace(/\.?0+$/, "") || "0"; };
  $("delay").oninput = () => { $("dl").textContent = (+$("delay").value).toFixed(2).replace(/\.?0+$/, "") || "0"; };
  $("go").onclick = runHold;
  $("rand").onclick = () => { room = DOOR.randomRoom(); placing = 0; drawStart(); };
  cv.addEventListener("click", (e) => {
    if (mode === "evolve") return;
    const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) * W / r.width - OX) / S, y = 6 - ((e.clientY - r.top) * H / r.height - OY) / S;
    if (x < 0.4 || x > 6.6 || y < 0.4 || y > 5.6) return;
    if (placing === 0) { room = [x, y, room[2], room[3]]; placing = 1; } else { room = [room[0], room[1], x, y]; placing = 0; }
    if (anim) { cancelAnimationFrame(anim); anim = null; } drawStart();
  });

  // ---------- break the rule ----------
  let nt = 0, nb = 0;
  function broke(res) {
    if (res.exits !== 1) return null;
    const left = res.tout[0] < 0 ? 0 : 1, f = res.first; if (f[left] < 0) return true;
    const other = f[1 - left]; return other >= 0 && other < f[left];
  }
  $("try1").onclick = () => {
    const res = DOOR.run(J.genomes.d0, room, 0, 40, true); const b = broke(res);
    nt++; if (b) nb++; $("nt").textContent = nt; $("nb").textContent = nb;
    play(res, () => { $("rres").textContent = verdict(res); }, "DOOR SHUTS STRAIGHT AWAY");
  };
  $("try100").onclick = () => {
    let found = null;
    for (let i = 0; i < 100; i++) { const st = DOOR.randomRoom(); const res = DOOR.run(J.genomes.d0, st, 0, 40, false); const b = broke(res); nt++; if (b) { nb++; if (!found) found = st; } }
    $("nt").textContent = nt; $("nb").textContent = nb;
    if (found) { room = found; $("rres").textContent = "Found one! It's loaded in the room above. Press \"Try this room\" to watch it."; drawStart(); }
    else $("rres").textContent = "No luck in those 100 rooms. The rule held every time.";
  };
  $("clr").onclick = () => { nt = nb = 0; $("nt").textContent = 0; $("nb").textContent = 0; $("rres").textContent = ""; };

  // ---------- evolve ----------
  let worker = null, hist = [];
  const ce = $("chartE"), cx2 = ce.getContext("2d");
  function chart() {
    const w = ce.width = ce.clientWidth * 2, h = ce.height = 280; cx2.clearRect(0, 0, w, h);
    cx2.fillStyle = "rgba(36,87,72,.9)"; cx2.fillRect(0, 0, w, h);
    const n = Math.max(20, hist.length);
    for (const [k, col] of [["one", C.sage], ["both", C.leaf]]) {
      cx2.strokeStyle = col; cx2.lineWidth = 4; cx2.beginPath();
      hist.forEach((p, i) => { const x = 10 + (w - 20) * i / (n - 1), y = h - 10 - (h - 20) * p[k]; i ? cx2.lineTo(x, y) : cx2.moveTo(x, y); }); cx2.stroke();
    }
  }
  $("edelay").oninput = () => $("edl").textContent = (+$("edelay").value).toFixed(2).replace(/\.?0+$/, "") || "0";
  $("N").oninput = () => $("nl").textContent = $("N").value;
  $("RN").oninput = () => $("rl").textContent = $("RN").value;
  $("startE").onclick = () => {
    if (worker) worker.terminate();
    worker = new Worker("evolve-worker.js"); hist = []; chart();
    worker.onmessage = (e) => {
      const m = e.data; hist.push({ one: m.one, both: m.both }); evoBest = m.best; chart();
      $("statusE").textContent = `Generation ${m.gen}: 1 out in ${Math.round(m.one * 100)}% of attempts, both out in ${Math.round(m.both * 100)}%.`;
      $("showE").disabled = false;
    };
    worker.postMessage({ type: "start", cfg: { N: +$("N").value, rooms: +$("RN").value, delay: +$("edelay").value, seed: Date.now() % 100000 } });
    $("pauseE").disabled = false; $("pauseE").textContent = "Pause";
  };
  $("pauseE").onclick = () => {
    if (!worker) return; const p = $("pauseE").textContent === "Pause";
    worker.postMessage({ type: p ? "pause" : "resume" }); $("pauseE").textContent = p ? "Resume" : "Pause";
  };
  $("showE").onclick = () => { if (evoBest) { const res = DOOR.run(evoBest, DOOR.randomRoom(), +$("edelay").value, 40, true); play(res, null, "YOUR BEST PAIR"); } };

  // ---------- tabs ----------
  document.querySelectorAll(".tab").forEach((b) => b.onclick = () => {
    document.querySelectorAll(".tab").forEach((x) => x.setAttribute("aria-selected", x === b ? "true" : "false"));
    document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("on", p.id === "p-" + b.dataset.p));
    mode = b.dataset.p; if (anim) { cancelAnimationFrame(anim); anim = null; } drawStart();
  });

  fetch("run5.json").then((r) => r.json()).then((j) => { J = j; drawStart(); chart(); });
})();
