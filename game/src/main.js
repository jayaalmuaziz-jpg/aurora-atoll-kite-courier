// Aurora Atoll — Kite Courier.
// A complete open-world courier adventure on one island: walk, sprint,
// ride four vehicles, sail the lagoon, follow the golden route through a
// six-stage quest chain, and light the Festival of First Light.
"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const VW = canvas.width, VH = canvas.height;
const scatter = buildScatter();
const params = new URLSearchParams(location.search);
const shotMode = params.get("shot"); // title | harbor | road | map | finale

const state = {
  mode: shotMode ? "play" : "title", // title | play | pause | map | dialogue
  time: 0,
  dayT: 0.32, // 0 dawn .. 0.5 noon .. 1 night, wraps
  player: { x: 760, y: 1620, vx: 0, vy: 0, dir: 1, walkPhase: 0, stamina: 1, vehicle: null },
  camera: { x: 760, y: 1560 },
  quest: 0,
  coins: 0,
  shards: 0,
  discovered: new Set(["harbor"]),
  dialogue: null,
  toast: null,
  particles: [],
  fireworks: [],
  festival: false,
  keys: {},
  stepTimer: 0
};

const landmarkById = Object.fromEntries(WORLD.landmarks.map((l) => [l.id, l]));

function questTarget() {
  const q = WORLD.quests[state.quest];
  if (!q || q.target === "done" || q.target === "shards") return null;
  if (q.target === "lantern") return { x: 3050, y: 2580, name: "Dawn Lantern" };
  const l = landmarkById[q.target];
  return l ? { x: l.x, y: l.y, name: l.name } : null;
}

function toast(text, sub) {
  state.toast = { text, sub: sub || "", until: state.time + 4.2 };
}

function burst(x, y, colors, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (0.3 + Math.random() * 0.7) * (speed || 160);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0.7 + Math.random() * 0.8, age: 0,
      color: colors[Math.floor(Math.random() * colors.length)],
      r: 2 + Math.random() * 3.5
    });
  }
}

function launchFirework() {
  const x = state.camera.x + (Math.random() - 0.5) * 1100;
  const y = state.camera.y - 260 - Math.random() * 160;
  state.fireworks.push({ x, y, age: 0, hue: Math.floor(Math.random() * 360) });
  Sfx.firework();
}

// ---------- input ----------
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  state.keys[k] = true;
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
  Sfx.unlock();
  if (state.mode === "title" && (k === "enter" || k === " ")) startGame();
  else if (k === "m" && (state.mode === "play" || state.mode === "map"))
    state.mode = state.mode === "map" ? "play" : "map";
  else if (k === "p" && (state.mode === "play" || state.mode === "pause"))
    state.mode = state.mode === "pause" ? "play" : "pause";
  else if (k === "e") interact();
  else if (k === "escape" && state.mode === "map") state.mode = "play";
});
addEventListener("keyup", (e) => { state.keys[e.key.toLowerCase()] = false; });
canvas.addEventListener("pointerdown", () => {
  Sfx.unlock();
  if (state.mode === "title") startGame();
  else if (state.mode === "dialogue") advanceDialogue();
});

function startGame() {
  state.mode = "play";
  toast("Quest: " + WORLD.quests[0].title, "Talk to Captain Lio at Lantern Harbor (E)");
  Sfx.quest();
}

function nearest(list, maxDist, getXY) {
  const p = state.player;
  let best = null, bestD = maxDist;
  for (const item of list) {
    const [x, y] = getXY(item);
    const d = Math.hypot(x - p.x, y - p.y);
    if (d < bestD) { best = item; bestD = d; }
  }
  return best;
}

function interact() {
  if (state.mode === "dialogue") { advanceDialogue(); return; }
  if (state.mode !== "play") return;
  const p = state.player;
  // Dawn Lantern finale.
  if (state.quest === 4 && Math.hypot(p.x - 3050, p.y - 2580) < 150) {
    state.quest = 5;
    state.festival = true;
    state.dayT = 0.96;
    toast("🎆 Festival of First Light!", "The aurora answers the lantern. You did it, courier!");
    Sfx.fanfare();
    for (let i = 0; i < 7; i++) setTimeout(launchFirework, i * 420);
    return;
  }
  const npc = nearest(WORLD.npcs, 110, (n) => [n.x, n.y]);
  if (npc) {
    state.mode = "dialogue";
    state.dialogue = { npc, line: 0 };
    Sfx.talk();
    return;
  }
  if (p.vehicle) {
    p.vehicle.x = p.x; p.vehicle.y = p.y;
    toast("Parked the " + p.vehicle.name, "");
    p.vehicle = null;
    Sfx.ride();
    return;
  }
  const v = nearest(WORLD.vehicles, 110, (veh) => [veh.x, veh.y]);
  if (v) {
    p.vehicle = v;
    toast("Riding: " + v.name + " " + v.emoji, v.water ? "Sails on water — mind the shore." : "Shift boosts. E to hop off.");
    Sfx.ride();
  }
}

function advanceDialogue() {
  const d = state.dialogue;
  if (!d) { state.mode = "play"; return; }
  d.line++;
  Sfx.talk();
  if (d.line < d.npc.lines.length) return;
  state.dialogue = null;
  state.mode = "play";
  // Quest hand-ins happen when the right person finishes talking.
  const q = WORLD.quests[state.quest];
  const p = state.player;
  const nearTarget = () => {
    const t = questTarget();
    return t && Math.hypot(p.x - t.x, p.y - t.y) < 420;
  };
  if (state.quest === 0 && d.npc.name === "Mira the Trader" && nearTarget()) advanceQuest();
  else if (state.quest === 0 && d.npc.name === "Captain Lio")
    toast("Parcel collected 📦", "Deliver it to Mira at Driftwood Market — follow the golden route.");
  else if (state.quest === 1 && d.npc.name === "Keeper Bram" && nearTarget()) advanceQuest();
  else if (state.quest === 3 && d.npc.name === "Sister Alba" && nearTarget()) advanceQuest();
}

function advanceQuest() {
  state.quest = Math.min(state.quest + 1, WORLD.quests.length - 1);
  const q = WORLD.quests[state.quest];
  toast("Quest complete! Next: " + q.title, q.text);
  Sfx.quest();
  burst(state.player.x, state.player.y - 30, ["#ffd166", "#7fe7dc", "#ff8fab"], 42, 220);
}

// ---------- simulation ----------
function walkable(x, y) {
  const p = state.player;
  const onWater = !pointInCoast(x, y) || inLake(x, y);
  if (p.vehicle && p.vehicle.water) return onWater;
  if (p.vehicle) return !onWater;
  return !onWater;
}

function update(dt) {
  state.time += dt;
  state.dayT = (state.dayT + dt / 240) % 1; // a full day in four minutes
  if (state.festival && Math.random() < dt * 0.9) launchFirework();

  for (const pt of state.particles) {
    pt.age += dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 260 * dt;
  }
  state.particles = state.particles.filter((pt) => pt.age < pt.life);
  for (const f of state.fireworks) f.age += dt;
  state.fireworks = state.fireworks.filter((f) => f.age < 1.6);

  if (state.mode !== "play") return;
  const p = state.player;
  let ax = 0, ay = 0;
  if (state.keys["a"] || state.keys["arrowleft"]) ax -= 1;
  if (state.keys["d"] || state.keys["arrowright"]) ax += 1;
  if (state.keys["w"] || state.keys["arrowup"]) ay -= 1;
  if (state.keys["s"] || state.keys["arrowdown"]) ay += 1;
  const len = Math.hypot(ax, ay) || 1;
  ax /= len; ay /= len;

  const sprinting = state.keys["shift"] && p.stamina > 0.02 && (ax || ay);
  if (sprinting && !p.vehicle) p.stamina = Math.max(0, p.stamina - dt * 0.32);
  else p.stamina = Math.min(1, p.stamina + dt * 0.22);

  const base = p.vehicle ? p.vehicle.speed : 235;
  const speed = base * (sprinting ? 1.65 : 1);
  const nx = p.x + ax * speed * dt;
  const ny = p.y + ay * speed * dt;
  if (walkable(nx, p.y)) p.x = nx;
  if (walkable(p.x, ny)) p.y = ny;
  if (ax) p.dir = ax > 0 ? 1 : -1;
  if (ax || ay) {
    p.walkPhase += dt * (p.vehicle ? 4 : sprinting ? 13 : 9);
    state.stepTimer -= dt;
    if (state.stepTimer <= 0 && !p.vehicle) { Sfx.step(); state.stepTimer = sprinting ? 0.24 : 0.34; }
    if (p.vehicle && Math.random() < dt * 14)
      burst(p.x - ax * 26, p.y + 16, p.vehicle.water ? ["#bfeaff", "#ffffff"] : ["#e8dcc0", "#cbb98a"], 2, 60);
  }
  if (p.vehicle) { p.vehicle.x = p.x; p.vehicle.y = p.y; }

  // Pickups.
  for (const c of scatter.coins) {
    if (!c.taken && Math.hypot(c.x - p.x, c.y - p.y) < 42) {
      c.taken = true; state.coins++;
      Sfx.coin(); burst(c.x, c.y, ["#ffd166", "#fff3b0"], 10, 110);
    }
  }
  for (const s of scatter.shards) {
    if (!s.taken && Math.hypot(s.x - p.x, s.y - p.y) < 52) {
      s.taken = true; state.shards++;
      Sfx.shard(); burst(s.x, s.y, ["#7fe7dc", "#c3a6ff", "#ffffff"], 26, 190);
      toast("Aurora Shard " + state.shards + " / 10 ✦",
            state.quest === 2 ? "Keeper Bram needs 5. " + Math.max(0, 5 - state.shards) + " to go." : "It hums with northern light.");
      if (state.quest === 2 && state.shards >= 5) advanceQuest();
    }
  }
  // Landmark discovery.
  for (const l of WORLD.landmarks) {
    if (!state.discovered.has(l.id) && Math.hypot(l.x - p.x, l.y - p.y) < 300) {
      state.discovered.add(l.id);
      toast(l.icon + " Discovered: " + l.name, l.blurb);
      Sfx.discover();
    }
  }
  // Camera follows with a soft lead.
  const lead = 90;
  state.camera.x += (p.x + ax * lead - state.camera.x) * Math.min(1, dt * 4);
  state.camera.y += (p.y + ay * lead - state.camera.y) * Math.min(1, dt * 4);
}

// ---------- drawing ----------
function dayPalette() {
  const t = state.dayT;
  // keyframes: dawn, noon, dusk, night
  const stops = [
    { t: 0.0, sky: "rgba(255,170,110,0.20)", dark: 0.12 },
    { t: 0.3, sky: "rgba(255,255,255,0)", dark: 0 },
    { t: 0.62, sky: "rgba(255,140,90,0.22)", dark: 0.16 },
    { t: 0.85, sky: "rgba(10,20,70,0.45)", dark: 0.5 },
    { t: 1.0, sky: "rgba(255,170,110,0.20)", dark: 0.12 }
  ];
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i], b = stops[i + 1];
    if (t >= a.t && t <= b.t) {
      const f = (t - a.t) / (b.t - a.t || 1);
      return { dark: a.dark + (b.dark - a.dark) * f, tint: f < 0.5 ? a.sky : b.sky };
    }
  }
  return { dark: 0, tint: "rgba(0,0,0,0)" };
}

function coastPath(c, scale, ox, oy) {
  const pts = WORLD.coast;
  c.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    const [px, py] = pts[(i + pts.length - 1) % pts.length];
    const [nx2, ny2] = pts[(i + 1) % pts.length];
    const mx = ((px + x) / 2) * scale + ox, my = ((py + y) / 2) * scale + oy;
    if (i === 0) c.moveTo(mx, my);
    c.quadraticCurveTo(x * scale + ox, y * scale + oy,
                       ((x + nx2) / 2) * scale + ox, ((y + ny2) / 2) * scale + oy);
  }
  c.closePath();
}

function drawWorld(c, camX, camY, scale, ox, oy, detailed) {
  const X = (x) => (x - camX) * scale + ox;
  const Y = (y) => (y - camY) * scale + oy;
  // Ocean.
  const ocean = c.createLinearGradient(0, 0, 0, VH);
  ocean.addColorStop(0, "#1b6f9e"); ocean.addColorStop(1, "#0d4a70");
  c.fillStyle = ocean;
  c.fillRect(0, 0, VW, VH);
  c.strokeStyle = "rgba(255,255,255,0.16)";
  c.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const wx = ((i * 613 + state.time * 22) % (VW + 160)) - 80;
    const wy = (i * 271) % VH;
    c.beginPath(); c.arc(wx, wy, 22 + (i % 5) * 7, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
  }
  // Sand rim, then grass.
  coastPath(c, scale, ox - camX * scale, oy - camY * scale);
  c.fillStyle = "#f2ddae"; c.fill();
  c.save();
  c.translate(X(2200), Y(1600)); c.scale(0.965, 0.95); c.translate(-X(2200), -Y(1600));
  coastPath(c, scale, ox - camX * scale, oy - camY * scale);
  const grass = c.createRadialGradient(X(2200), Y(1500), 200, X(2200), Y(1600), 2400 * scale);
  grass.addColorStop(0, "#8fce6e"); grass.addColorStop(0.7, "#67b356"); grass.addColorStop(1, "#4e9a4c");
  c.fillStyle = grass; c.fill();
  c.restore();
  // Lake.
  c.beginPath();
  c.ellipse(X(WORLD.lake.x), Y(WORLD.lake.y), WORLD.lake.rx * scale, WORLD.lake.ry * scale, 0, 0, Math.PI * 2);
  c.fillStyle = "#3fa7c4"; c.fill();
  c.strokeStyle = "#f2ddae"; c.lineWidth = 7 * scale + 1; c.stroke();
  // Roads.
  c.lineCap = "round"; c.lineJoin = "round";
  for (const road of WORLD.roads) {
    c.beginPath();
    road.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y))));
    c.strokeStyle = "#e6cf9e"; c.lineWidth = Math.max(3, 46 * scale); c.stroke();
    c.strokeStyle = "rgba(160,120,70,0.5)"; c.lineWidth = Math.max(1, 4 * scale);
    c.setLineDash([16 * scale + 4, 20 * scale + 6]); c.stroke(); c.setLineDash([]);
  }
  if (!detailed) return { X, Y };
  const view = (x, y, m) => Math.abs(x - camX) < VW / scale / 2 + m && Math.abs(y - camY) < VH / scale / 2 + m;
  for (const f of scatter.flowers) if (view(f.x, f.y, 40)) {
    c.fillStyle = f.c; c.beginPath(); c.arc(X(f.x), Y(f.y), 3.4, 0, Math.PI * 2); c.fill();
  }
  for (const h of scatter.houses) if (view(h.x, h.y, 120)) drawHouse(c, X(h.x), Y(h.y), h);
  for (const r of scatter.rocks) if (view(r.x, r.y, 80)) {
    c.save(); c.translate(X(r.x), Y(r.y)); c.rotate(r.rot);
    c.fillStyle = "#9aa5a1";
    c.beginPath(); c.ellipse(0, 0, 22 * r.s, 15 * r.s, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = "rgba(255,255,255,0.35)";
    c.beginPath(); c.ellipse(-6 * r.s, -5 * r.s, 10 * r.s, 6 * r.s, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  const sortedTrees = scatter.trees.filter((t) => view(t.x, t.y, 90)).sort((a, b) => a.y - b.y);
  for (const t of sortedTrees) drawTree(c, X(t.x), Y(t.y), t);
  // Coins and shards.
  for (const coin of scatter.coins) {
    if (coin.taken || !view(coin.x, coin.y, 40)) continue;
    const bob = Math.sin(state.time * 3.4 + coin.x * 0.05) * 4;
    c.fillStyle = "#ffd166"; c.strokeStyle = "#b8860b"; c.lineWidth = 2;
    c.beginPath(); c.arc(X(coin.x), Y(coin.y) + bob, 10, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = "#b8860b"; c.font = "bold 11px sans-serif"; c.textAlign = "center";
    c.fillText("✦", X(coin.x), Y(coin.y) + bob + 4);
  }
  for (const s of scatter.shards) {
    if (s.taken || !view(s.x, s.y, 60)) continue;
    const bob = Math.sin(state.time * 2.6 + s.y * 0.04) * 7;
    const glow = c.createRadialGradient(X(s.x), Y(s.y) + bob, 2, X(s.x), Y(s.y) + bob, 46);
    glow.addColorStop(0, "rgba(127,231,220,0.75)"); glow.addColorStop(1, "rgba(127,231,220,0)");
    c.fillStyle = glow; c.beginPath(); c.arc(X(s.x), Y(s.y) + bob, 46, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#a7fff4"; c.strokeStyle = "#1b8a7d"; c.lineWidth = 2;
    c.beginPath();
    c.moveTo(X(s.x), Y(s.y) + bob - 22); c.lineTo(X(s.x) + 13, Y(s.y) + bob);
    c.lineTo(X(s.x), Y(s.y) + bob + 22); c.lineTo(X(s.x) - 13, Y(s.y) + bob);
    c.closePath(); c.fill(); c.stroke();
  }
  // Landmark beacons.
  for (const l of WORLD.landmarks) {
    if (!view(l.x, l.y, 160)) continue;
    drawLandmark(c, X(l.x), Y(l.y), l);
  }
  for (const v of WORLD.vehicles) {
    if (state.player.vehicle === v || !view(v.x, v.y, 120)) continue;
    drawVehicle(c, X(v.x), Y(v.y), v, 1);
    label(c, X(v.x), Y(v.y) - 52, v.name, "rgba(10,40,60,0.72)");
  }
  for (const n of WORLD.npcs) if (view(n.x, n.y, 120)) {
    drawPerson(c, X(n.x), Y(n.y), n.color, n.hat, 1, Math.sin(state.time * 2 + n.x) * 0.06);
    label(c, X(n.x), Y(n.y) - 64, n.name, "rgba(10,40,60,0.72)");
    const q = WORLD.quests[state.quest];
    if (q && q.giver === n.name) {
      const bob = Math.sin(state.time * 4) * 5;
      c.font = "30px sans-serif"; c.textAlign = "center";
      c.fillText("❗", X(n.x), Y(n.y) - 84 + bob);
    }
  }
  return { X, Y };
}

function label(c, x, y, text, bg) {
  c.font = "600 14px 'Segoe UI', sans-serif";
  const w = c.measureText(text).width + 16;
  c.fillStyle = bg;
  c.beginPath(); c.roundRect(x - w / 2, y - 13, w, 22, 11); c.fill();
  c.fillStyle = "#ffffff"; c.textAlign = "center";
  c.fillText(text, x, y + 3);
}

function drawHouse(c, x, y, h) {
  const w = h.w, hh = h.w * 0.72;
  c.fillStyle = "rgba(0,0,0,0.16)";
  c.beginPath(); c.ellipse(x, y + hh * 0.55, w * 0.62, 12, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#fff4e0"; c.fillRect(x - w / 2, y - hh / 2, w, hh);
  c.fillStyle = h.roof;
  c.beginPath();
  c.moveTo(x - w / 2 - 8, y - hh / 2); c.lineTo(x, y - hh / 2 - w * 0.42);
  c.lineTo(x + w / 2 + 8, y - hh / 2); c.closePath(); c.fill();
  c.fillStyle = "#7a4a21"; c.fillRect(x - 9, y + hh / 2 - 30, 18, 30);
  c.fillStyle = "#ffe9a8";
  c.fillRect(x - w / 2 + 9, y - 8, 14, 14); c.fillRect(x + w / 2 - 23, y - 8, 14, 14);
}

function drawTree(c, x, y, t) {
  const s = t.s;
  c.fillStyle = "rgba(0,0,0,0.15)";
  c.beginPath(); c.ellipse(x, y + 4, 26 * s, 8 * s, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#7a4a21"; c.fillRect(x - 4 * s, y - 22 * s, 8 * s, 26 * s);
  const greens = ["#2e7d46", "#3c9957", "#57b368"];
  for (let i = 0; i < 3; i++) {
    c.fillStyle = greens[(i + Math.floor(t.hue * 3)) % 3];
    c.beginPath();
    c.arc(x + (i - 1) * 15 * s, y - (34 + (i === 1 ? 14 : 0)) * s, (24 - i * 3) * s, 0, Math.PI * 2);
    c.fill();
  }
}

function drawLandmark(c, x, y, l) {
  c.fillStyle = "rgba(0,0,0,0.18)";
  c.beginPath(); c.ellipse(x, y + 26, 52, 14, 0, 0, Math.PI * 2); c.fill();
  if (l.id === "lighthouse") {
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i % 2 ? "#e4572e" : "#ffffff";
      c.fillRect(x - 20 + i * 2, y - 118 + i * 30, 40 - i * 4, 30);
    }
    c.fillStyle = "#33526e"; c.fillRect(x - 24, y - 140, 48, 22);
    const beam = 0.35 + 0.3 * Math.sin(state.time * 0.9);
    const grad = c.createRadialGradient(x, y - 129, 4, x, y - 129, 190);
    grad.addColorStop(0, "rgba(255,240,170," + beam + ")"); grad.addColorStop(1, "rgba(255,240,170,0)");
    c.fillStyle = grad; c.beginPath(); c.arc(x, y - 129, 190, 0, Math.PI * 2); c.fill();
  } else if (l.id === "temple") {
    c.fillStyle = "#c0392b";
    c.fillRect(x - 58, y - 96, 14, 122); c.fillRect(x + 44, y - 96, 14, 122);
    c.fillRect(x - 78, y - 116, 156, 18); c.fillRect(x - 62, y - 76, 124, 12);
    // Dawn Lantern.
    const lit = state.festival;
    const glow = c.createRadialGradient(x, y - 30, 4, x, y - 30, lit ? 210 : 80);
    glow.addColorStop(0, lit ? "rgba(255,209,102,0.85)" : "rgba(255,209,102,0.35)");
    glow.addColorStop(1, "rgba(255,209,102,0)");
    c.fillStyle = glow; c.beginPath(); c.arc(x, y - 30, lit ? 210 : 80, 0, Math.PI * 2); c.fill();
    c.font = "54px sans-serif"; c.textAlign = "center"; c.fillText("🏮", x, y - 8);
  } else if (l.id === "falls") {
    c.fillStyle = "#8d9a9e"; c.fillRect(x - 66, y - 130, 132, 150);
    const grad = c.createLinearGradient(x, y - 130, x, y + 30);
    grad.addColorStop(0, "#bfeaff"); grad.addColorStop(1, "#3fa7c4");
    c.fillStyle = grad; c.fillRect(x - 26, y - 130, 52, 158);
    c.font = "40px sans-serif"; c.textAlign = "center"; c.fillText("🌈", x + 66, y - 96);
  } else if (l.id === "windmill") {
    c.fillStyle = "#fff4e0";
    c.beginPath(); c.moveTo(x - 30, y + 26); c.lineTo(x - 14, y - 92);
    c.lineTo(x + 14, y - 92); c.lineTo(x + 30, y + 26); c.closePath(); c.fill();
    c.save(); c.translate(x, y - 92); c.rotate(state.time * 0.7);
    c.fillStyle = "#ff8fab";
    for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.fillRect(-7, -74, 14, 74); }
    c.restore();
  } else {
    c.font = "52px sans-serif"; c.textAlign = "center";
    c.fillText(l.icon, x, y - 18 + Math.sin(state.time * 2 + x * 0.01) * 4);
  }
  label(c, x, y + 52, l.name, "rgba(10,40,60,0.66)");
}

function drawVehicle(c, x, y, v, dir) {
  c.fillStyle = "rgba(0,0,0,0.2)";
  c.beginPath(); c.ellipse(x, y + 20, 44, 12, 0, 0, Math.PI * 2); c.fill();
  c.save(); c.translate(x, y); c.scale(dir, 1);
  c.fillStyle = v.color;
  c.beginPath(); c.roundRect(-42, -20, 84, 34, 14); c.fill();
  c.fillStyle = "rgba(255,255,255,0.85)";
  c.beginPath(); c.roundRect(-20, -38, 42, 24, 9); c.fill();
  c.fillStyle = "#22303c";
  for (const wx of [-26, 26]) { c.beginPath(); c.arc(wx, 16, 12, 0, Math.PI * 2); c.fill(); }
  c.font = "30px sans-serif"; c.textAlign = "center"; c.fillText(v.emoji, 0, -44);
  c.restore();
}

function drawPerson(c, x, y, color, hat, dir, bob) {
  c.fillStyle = "rgba(0,0,0,0.22)";
  c.beginPath(); c.ellipse(x, y + 24, 20, 7, 0, 0, Math.PI * 2); c.fill();
  const by = y + Math.abs(bob) * 6;
  c.fillStyle = "#33415c";
  c.fillRect(x - 11, by + 2, 9, 22); c.fillRect(x + 3, by + 2, 9, 22);
  c.fillStyle = color;
  c.beginPath(); c.roundRect(x - 16, by - 30, 32, 36, 10); c.fill();
  c.fillStyle = "#f2c79b";
  c.beginPath(); c.arc(x, by - 44, 15, 0, Math.PI * 2); c.fill();
  c.fillStyle = hat;
  c.beginPath(); c.arc(x, by - 50, 16, Math.PI, 0); c.fill();
  c.fillRect(x - 19, by - 52, 38, 5);
  c.fillStyle = "#22303c";
  c.beginPath(); c.arc(x + dir * 6, by - 44, 2.4, 0, Math.PI * 2); c.fill();
}

function drawPlayer(c, X, Y) {
  const p = state.player;
  const x = X(p.x), y = Y(p.y);
  if (p.vehicle) {
    drawVehicle(c, x, y + 6, p.vehicle, p.dir);
    drawPerson(c, x, y - 26, "#ff6b6b", "#c0392b", p.dir, Math.sin(p.walkPhase) * 0.4);
  } else {
    const bob = Math.sin(p.walkPhase) * ((state.keys["w"] || state.keys["a"] || state.keys["s"] || state.keys["d"]) ? 1 : 0.15);
    drawPerson(c, x, y, "#ff6b6b", "#c0392b", p.dir, bob);
    // Courier kite trailing behind.
    const kx = x - p.dir * (54 + Math.sin(state.time * 2.2) * 10);
    const ky = y - 118 + Math.cos(state.time * 1.7) * 12;
    c.strokeStyle = "rgba(255,255,255,0.75)"; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(x, y - 34);
    c.quadraticCurveTo((x + kx) / 2, (y + ky) / 2 + 26, kx, ky); c.stroke();
    c.save(); c.translate(kx, ky); c.rotate(Math.sin(state.time * 2.2) * 0.25);
    c.fillStyle = "#ffd166";
    c.beginPath(); c.moveTo(0, -24); c.lineTo(17, 0); c.lineTo(0, 30); c.lineTo(-17, 0); c.closePath(); c.fill();
    c.fillStyle = "#ff6b6b";
    c.beginPath(); c.moveTo(0, -24); c.lineTo(17, 0); c.lineTo(0, 0); c.closePath(); c.fill();
    c.restore();
  }
  label(c, x, y - 86, "You · Kite Courier", "rgba(140,40,40,0.78)");
}

function panel(c, x, y, w, h, alpha) {
  c.fillStyle = "rgba(8,34,52," + (alpha || 0.82) + ")";
  c.beginPath(); c.roundRect(x, y, w, h, 16); c.fill();
  c.strokeStyle = "rgba(255,255,255,0.22)"; c.lineWidth = 1.5; c.stroke();
}

function wrapText(c, text, x, y, maxW, lineH) {
  const words = text.split(" ");
  let line = "", yy = y;
  for (const w of words) {
    if (c.measureText(line + w).width > maxW && line) {
      c.fillText(line, x, yy); line = ""; yy += lineH;
    }
    line += w + " ";
  }
  if (line) c.fillText(line, x, yy);
  return yy;
}

function drawRoute(c, X, Y) {
  const t = questTarget();
  if (!t) return;
  const p = state.player;
  c.save();
  c.strokeStyle = "rgba(255,209,102,0.9)";
  c.lineWidth = 5; c.lineCap = "round";
  c.setLineDash([4, 20]); c.lineDashOffset = -state.time * 46;
  c.beginPath(); c.moveTo(X(p.x), Y(p.y)); c.lineTo(X(t.x), Y(t.y)); c.stroke();
  c.setLineDash([]);
  const pulse = 26 + Math.sin(state.time * 4) * 6;
  c.strokeStyle = "#ffd166"; c.lineWidth = 4;
  c.beginPath(); c.arc(X(t.x), Y(t.y), pulse, 0, Math.PI * 2); c.stroke();
  c.font = "34px sans-serif"; c.textAlign = "center";
  c.fillText("⭐", X(t.x), Y(t.y) - 34 + Math.sin(state.time * 3) * 5);
  c.restore();
}

function drawMinimap(c) {
  const mw = 252, mh = 184, mx = VW - mw - 18, my = 18;
  panel(c, mx - 6, my - 6, mw + 12, mh + 12, 0.78);
  c.save();
  c.beginPath(); c.roundRect(mx, my, mw, mh, 10); c.clip();
  c.fillStyle = "#14607f"; c.fillRect(mx, my, mw, mh);
  const scale = mw / WORLD.width;
  coastPath(c, scale, mx, my - 6);
  c.fillStyle = "#67b356"; c.fill();
  c.beginPath();
  c.ellipse(mx + WORLD.lake.x * scale, my - 6 + WORLD.lake.y * scale,
            WORLD.lake.rx * scale, WORLD.lake.ry * scale, 0, 0, Math.PI * 2);
  c.fillStyle = "#3fa7c4"; c.fill();
  c.strokeStyle = "rgba(230,207,158,0.9)"; c.lineWidth = 2;
  for (const road of WORLD.roads) {
    c.beginPath();
    road.forEach(([x, y], i) => i ? c.lineTo(mx + x * scale, my - 6 + y * scale)
                                   : c.moveTo(mx + x * scale, my - 6 + y * scale));
    c.stroke();
  }
  for (const l of WORLD.landmarks) {
    c.fillStyle = state.discovered.has(l.id) ? l.tint : "rgba(255,255,255,0.45)";
    c.beginPath(); c.arc(mx + l.x * scale, my - 6 + l.y * scale, 4, 0, Math.PI * 2); c.fill();
  }
  const t = questTarget();
  if (t) {
    c.font = "16px sans-serif"; c.textAlign = "center";
    c.fillText("⭐", mx + t.x * scale, my - 2 + t.y * scale);
  }
  const p = state.player;
  c.fillStyle = "#ff4757"; c.strokeStyle = "#fff"; c.lineWidth = 2;
  c.beginPath(); c.arc(mx + p.x * scale, my - 6 + p.y * scale, 6, 0, Math.PI * 2); c.fill(); c.stroke();
  c.restore();
  c.fillStyle = "rgba(255,255,255,0.85)"; c.font = "600 12px sans-serif"; c.textAlign = "left";
  c.fillText("AURORA ATOLL · M = big map", mx + 4, my + mh + 2);
}

function drawHUD(c) {
  const q = WORLD.quests[state.quest];
  panel(c, 18, 18, 430, 118);
  c.textAlign = "left";
  c.fillStyle = "#ffd166"; c.font = "700 15px 'Segoe UI', sans-serif";
  c.fillText("🪁 QUEST " + (state.quest + 1) + " / " + WORLD.quests.length + " — " + q.title.toUpperCase(), 38, 48);
  c.fillStyle = "#ffffff"; c.font = "16px 'Segoe UI', sans-serif";
  wrapText(c, q.text, 38, 74, 392, 21);
  const t = questTarget();
  if (t) {
    const d = Math.round(Math.hypot(t.x - state.player.x, t.y - state.player.y) / 10);
    c.fillStyle = "#7fe7dc"; c.font = "600 14px sans-serif";
    c.fillText("⭐ " + t.name + " · " + d + " m", 38, 124);
  } else if (state.quest === 2) {
    c.fillStyle = "#7fe7dc"; c.font = "600 14px sans-serif";
    c.fillText("✦ Shards " + state.shards + " / 5 needed", 38, 124);
  }
  // Counters.
  panel(c, 18, VH - 64, 470, 46, 0.78);
  c.fillStyle = "#ffffff"; c.font = "600 17px sans-serif";
  c.fillText("🪙 " + state.coins + " coins    ✦ " + state.shards + " / 10 shards    📍 " +
             state.discovered.size + " / 10 landmarks", 38, VH - 35);
  // Stamina.
  if (!state.player.vehicle) {
    c.fillStyle = "rgba(255,255,255,0.25)";
    c.beginPath(); c.roundRect(18, VH - 88, 180, 12, 6); c.fill();
    c.fillStyle = "#8be08b";
    c.beginPath(); c.roundRect(18, VH - 88, 180 * state.player.stamina, 12, 6); c.fill();
  }
  // Interact prompt.
  const p = state.player;
  const npc = nearest(WORLD.npcs, 110, (n) => [n.x, n.y]);
  const veh = nearest(WORLD.vehicles, 110, (v) => [v.x, v.y]);
  let prompt = "";
  if (state.mode === "play") {
    if (state.quest === 4 && Math.hypot(p.x - 3050, p.y - 2580) < 150) prompt = "E — Light the Dawn Lantern 🏮";
    else if (npc) prompt = "E — Talk to " + npc.name;
    else if (p.vehicle) prompt = "E — Hop off the " + p.vehicle.name;
    else if (veh) prompt = "E — Ride the " + veh.name + " " + veh.emoji;
  }
  if (prompt) {
    c.font = "700 18px sans-serif";
    const w = c.measureText(prompt).width + 36;
    panel(c, VW / 2 - w / 2, VH - 92, w, 44, 0.88);
    c.fillStyle = "#ffd166"; c.textAlign = "center";
    c.fillText(prompt, VW / 2, VH - 64);
  }
  // Toast.
  if (state.toast && state.time < state.toast.until) {
    const a = Math.min(1, (state.toast.until - state.time) / 0.6);
    c.globalAlpha = a;
    panel(c, VW / 2 - 330, 26, 660, state.toast.sub ? 84 : 56, 0.88);
    c.fillStyle = "#ffd166"; c.font = "700 24px 'Segoe UI', sans-serif"; c.textAlign = "center";
    c.fillText(state.toast.text, VW / 2, 62);
    if (state.toast.sub) {
      c.fillStyle = "#ffffff"; c.font = "16px sans-serif";
      c.fillText(state.toast.sub, VW / 2, 90);
    }
    c.globalAlpha = 1;
  }
}

function drawDialogue(c) {
  const d = state.dialogue;
  if (!d) return;
  panel(c, 140, VH - 196, VW - 280, 150, 0.92);
  drawPerson(c, 216, VH - 118, d.npc.color, d.npc.hat, 1, 0);
  c.textAlign = "left";
  c.fillStyle = "#ffd166"; c.font = "700 21px 'Segoe UI', sans-serif";
  c.fillText(d.npc.name, 272, VH - 148);
  c.fillStyle = "#ffffff"; c.font = "20px 'Segoe UI', sans-serif";
  wrapText(c, d.npc.lines[d.line], 272, VH - 114, VW - 440, 27);
  c.fillStyle = "rgba(255,255,255,0.65)"; c.font = "14px sans-serif"; c.textAlign = "right";
  c.fillText("E / click ▸", VW - 172, VH - 66);
}

function drawBigMap(c) {
  c.fillStyle = "rgba(5,26,40,0.88)"; c.fillRect(0, 0, VW, VH);
  const scale = Math.min((VW - 120) / WORLD.width, (VH - 130) / WORLD.height);
  const ox = VW / 2, oy = VH / 2 + 18;
  const { X, Y } = drawWorld(c, 2200, 1600, scale, ox, oy, false);
  drawRoute(c, X, Y);
  for (const l of WORLD.landmarks) {
    c.font = "24px sans-serif"; c.textAlign = "center";
    c.fillText(state.discovered.has(l.id) ? l.icon : "❔", X(l.x), Y(l.y));
    label(c, X(l.x), Y(l.y) + 30, state.discovered.has(l.id) ? l.name : "???", "rgba(10,40,60,0.72)");
  }
  const p = state.player;
  c.fillStyle = "#ff4757"; c.strokeStyle = "#fff"; c.lineWidth = 3;
  c.beginPath(); c.arc(X(p.x), Y(p.y), 10, 0, Math.PI * 2); c.fill(); c.stroke();
  label(c, X(p.x), Y(p.y) - 22, "YOU", "rgba(140,40,40,0.85)");
  c.fillStyle = "#ffd166"; c.font = "800 34px 'Segoe UI', sans-serif"; c.textAlign = "center";
  c.fillText("🗺 Aurora Atoll", VW / 2, 52);
  c.fillStyle = "rgba(255,255,255,0.8)"; c.font = "16px sans-serif";
  c.fillText("Golden dashes = quest route · ⭐ = objective · M / Esc to close", VW / 2, VH - 24);
}

function drawTitle(c) {
  const { X, Y } = drawWorld(c, 1750, 1330, 0.42, VW / 2, VH / 2 + 60, true);
  drawPlayer(c, X, Y);
  const grad = c.createLinearGradient(0, 0, 0, VH);
  grad.addColorStop(0, "rgba(8,34,52,0.62)"); grad.addColorStop(0.55, "rgba(8,34,52,0.18)");
  grad.addColorStop(1, "rgba(8,34,52,0.66)");
  c.fillStyle = grad; c.fillRect(0, 0, VW, VH);
  c.textAlign = "center";
  c.fillStyle = "#7fe7dc"; c.font = "700 21px 'Segoe UI', sans-serif";
  c.fillText("✦  AN OPEN-WORLD COURIER ADVENTURE  ✦", VW / 2, 96);
  c.fillStyle = "#ffffff"; c.font = "900 92px 'Segoe UI', sans-serif";
  c.shadowColor = "rgba(0,0,0,0.45)"; c.shadowBlur = 18; c.shadowOffsetY = 5;
  c.fillText("AURORA ATOLL", VW / 2, 188);
  c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.fillStyle = "#ffd166"; c.font = "800 40px 'Segoe UI', sans-serif";
  c.fillText("🪁 Kite Courier 🪁", VW / 2, 246);
  panel(c, VW / 2 - 400, 286, 800, 128, 0.86);
  c.fillStyle = "#ffffff"; c.font = "19px 'Segoe UI', sans-serif"; c.textAlign = "left";
  wrapText(c, "Cross one whole island on foot, scooter, wind cart, dune jeep and lagoon skiff. " +
              "Deliver parcels along the golden route, gather Aurora Shards, discover 10 landmarks " +
              "and light the Festival of First Light at Dawn Temple.",
           VW / 2 - 368, 326, 736, 27);
  c.textAlign = "center";
  const pulse = 0.75 + Math.sin(state.time * 3.4) * 0.25;
  c.globalAlpha = pulse;
  c.fillStyle = "#ffd166"; c.font = "800 30px 'Segoe UI', sans-serif";
  c.fillText("▶  Press ENTER or click to start", VW / 2, 486);
  c.globalAlpha = 1;
  c.fillStyle = "rgba(255,255,255,0.88)"; c.font = "16px sans-serif";
  c.fillText("WASD / arrows move · Shift sprint · E talk / ride · M big map · P pause", VW / 2, 528);
}

function drawAurora(c) {
  const night = dayPalette().dark;
  if (night < 0.18) return;
  c.save();
  c.globalAlpha = Math.min(0.75, (night - 0.18) * 1.7);
  for (let band = 0; band < 3; band++) {
    const grad = c.createLinearGradient(0, 30 + band * 44, 0, 190 + band * 44);
    grad.addColorStop(0, band % 2 ? "rgba(195,166,255,0)" : "rgba(127,231,220,0)");
    grad.addColorStop(0.5, band % 2 ? "rgba(195,166,255,0.5)" : "rgba(110,255,190,0.55)");
    grad.addColorStop(1, "rgba(110,255,190,0)");
    c.fillStyle = grad;
    c.beginPath();
    c.moveTo(-40, 120 + band * 46);
    for (let x = -40; x <= VW + 40; x += 80)
      c.lineTo(x, 96 + band * 46 + Math.sin(x * 0.006 + state.time * 0.7 + band * 2) * 34);
    for (let x = VW + 40; x >= -40; x -= 80)
      c.lineTo(x, 196 + band * 46 + Math.sin(x * 0.006 + state.time * 0.7 + band * 2) * 34);
    c.closePath(); c.fill();
  }
  c.restore();
}

function render() {
  const c = ctx;
  c.clearRect(0, 0, VW, VH);
  if (state.mode === "title") { drawTitle(c); return; }
  if (state.mode === "map") { drawBigMap(c); return; }
  const scale = 0.62;
  const { X, Y } = drawWorld(c, state.camera.x, state.camera.y, scale, VW / 2, VH / 2, true);
  drawRoute(c, X, Y);
  drawPlayer(c, X, Y);
  for (const pt of state.particles) {
    c.globalAlpha = 1 - pt.age / pt.life;
    c.fillStyle = pt.color;
    c.beginPath(); c.arc(X(pt.x), Y(pt.y), pt.r, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
  for (const f of state.fireworks) {
    const t = f.age / 1.6;
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2;
      const r = t * 150;
      c.globalAlpha = 1 - t;
      c.fillStyle = "hsl(" + ((f.hue + i * 7) % 360) + ",95%,68%)";
      c.beginPath();
      c.arc(X(f.x) + Math.cos(a) * r, Y(f.y) + Math.sin(a) * r + t * t * 60, 3.4, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.globalAlpha = 1;
  const pal = dayPalette();
  c.fillStyle = pal.tint; c.fillRect(0, 0, VW, VH);
  if (pal.dark > 0.02) { c.fillStyle = "rgba(6,14,44," + pal.dark * 0.55 + ")"; c.fillRect(0, 0, VW, VH); }
  drawAurora(c);
  drawMinimap(c);
  drawHUD(c);
  if (state.mode === "dialogue") drawDialogue(c);
  if (state.mode === "pause") {
    c.fillStyle = "rgba(5,26,40,0.6)"; c.fillRect(0, 0, VW, VH);
    c.fillStyle = "#ffffff"; c.font = "800 52px sans-serif"; c.textAlign = "center";
    c.fillText("⏸ Paused", VW / 2, VH / 2);
    c.font = "19px sans-serif"; c.fillText("Press P to keep couriering", VW / 2, VH / 2 + 44);
  }
}

// Screenshot staging: ?shot=title|harbor|road|map|finale renders a real
// in-game state so screenshots are genuine renders of this code.
function stageShot(name) {
  const p = state.player;
  state.time = 12;
  if (name === "title") { state.mode = "title"; }
  else if (name === "harbor") {
    state.mode = "dialogue";
    p.x = 800; p.y = 1540; state.camera.x = 900; state.camera.y = 1480;
    state.dialogue = { npc: WORLD.npcs[0], line: 0 };
    state.quest = 0; state.coins = 12; state.shards = 1;
  } else if (name === "road") {
    state.mode = "play"; state.quest = 1;
    p.vehicle = WORLD.vehicles[2];
    p.x = 2620; p.y = 1360; state.camera.x = 2750; state.camera.y = 1330;
    state.coins = 34; state.shards = 3;
    state.discovered = new Set(["harbor", "market", "falls", "observatory"]);
    toast("Riding: Dune Jeep 🚙", "East road to the Aurora Lighthouse — lamp oil aboard!");
  } else if (name === "map") {
    state.mode = "map"; state.quest = 3;
    p.x = 2500; p.y = 1750;
    state.discovered = new Set(WORLD.landmarks.map((l) => l.id));
    state.coins = 58; state.shards = 7;
  } else if (name === "finale") {
    state.mode = "play"; state.quest = 5; state.festival = true; state.dayT = 0.86;
    p.x = 3050; p.y = 2660; state.camera.x = 3050; state.camera.y = 2560;
    state.coins = 76; state.shards = 10;
    state.discovered = new Set(WORLD.landmarks.map((l) => l.id));
    toast("🎆 Festival of First Light!", "The aurora answers the lantern. You did it, courier!");
    for (let i = 0; i < 6; i++) {
      state.fireworks.push({
        x: 3050 + (i - 2.5) * 330, y: 2180 - (i % 3) * 130,
        age: 0.35 + i * 0.14, hue: i * 58
      });
    }
  }
  render();
}

if (shotMode) {
  stageShot(shotMode);
  document.title = "shot-ready";
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
