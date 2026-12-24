// Aurora Atoll — world data.
// One hand-authored island, 4400 x 3200 world units. Everything the game
// draws or collides with is described here; main.js only interprets it.
"use strict";

const WORLD = {
  width: 4400,
  height: 3200,
  // The island silhouette: a ring of points, smoothed when drawn.
  coast: [
    [420, 1500], [520, 980], [820, 620], [1350, 430], [1950, 360],
    [2600, 420], [3250, 560], [3780, 900], [4020, 1400], [3960, 2000],
    [3620, 2520], [3050, 2860], [2350, 2980], [1650, 2920], [1050, 2680],
    [620, 2180], [450, 1820]
  ],
  // A lagoon lake in the south-west interior.
  lake: { x: 1280, y: 2050, rx: 430, ry: 300 },
  // Roads are polylines; the golden quest route follows them.
  roads: [
    [[760, 1560], [1200, 1420], [1750, 1330], [2350, 1300], [2950, 1360], [3480, 1500]],
    [[1750, 1330], [1900, 950], [2150, 640]],
    [[2350, 1300], [2500, 1750], [2750, 2250], [3050, 2620]],
    [[1200, 1420], [1050, 1850], [1150, 2350], [1500, 2620]],
    [[2950, 1360], [3200, 1000], [3450, 760]],
    [[1500, 2620], [2150, 2720], [3050, 2620]]
  ],
  landmarks: [
    { id: "harbor", name: "Lantern Harbor", x: 760, y: 1560, icon: "⚓", tint: "#ffb35c",
      blurb: "Fishing boats, kite stalls and the courier dock." },
    { id: "market", name: "Driftwood Market", x: 1750, y: 1330, icon: "🧺", tint: "#ff8f6b",
      blurb: "Where every road on the atoll trades gossip." },
    { id: "falls", name: "Rainbow Falls", x: 2150, y: 640, icon: "🌈", tint: "#7fe7dc",
      blurb: "Mist, rainbows and a very smug heron." },
    { id: "lighthouse", name: "Aurora Lighthouse", x: 3480, y: 1500, icon: "🗼", tint: "#ffe08a",
      blurb: "Its beam paints the night sky green and violet." },
    { id: "windmill", name: "Kitewind Hill", x: 3450, y: 760, icon: "🪁", tint: "#a8e063",
      blurb: "The best kite wind on the whole atoll." },
    { id: "lake", name: "Mirror Lagoon", x: 1280, y: 2050, icon: "🪞", tint: "#6bcbef",
      blurb: "Still water that doubles every sunset." },
    { id: "temple", name: "Dawn Temple", x: 3050, y: 2620, icon: "⛩", tint: "#ffd166",
      blurb: "Where the Festival of First Light begins." },
    { id: "cove", name: "Smuggler's Cove", x: 1050, y: 2350, icon: "🏴", tint: "#c3a6ff",
      blurb: "Nobody smuggles here anymore. Probably." },
    { id: "observatory", name: "Star Observatory", x: 2500, y: 1750, icon: "🔭", tint: "#9fd8ff",
      blurb: "Charts the aurora one ribbon at a time." },
    { id: "oasis", name: "Palm Oasis", x: 1500, y: 2620, icon: "🌴", tint: "#8be08b",
      blurb: "Shade, coconuts and a hammock with your name on it." }
  ],
  npcs: [
    { name: "Captain Lio", x: 820, y: 1480, color: "#ffb35c", hat: "#7a4a21",
      lines: ["Morning, courier! The festival kite string snapped again.",
              "Take this parcel to Driftwood Market, would you? Follow the golden route."] },
    { name: "Mira the Trader", x: 1820, y: 1260, color: "#ff8f6b", hat: "#8e2f4f",
      lines: ["Lio's parcel! Perfect timing — the kite silk is inside.",
              "Now the lighthouse keeper needs lamp oil before dusk. East road, all the way."] },
    { name: "Keeper Bram", x: 3420, y: 1420, color: "#ffe08a", hat: "#33526e",
      lines: ["Lamp oil, just in time. The aurora forecast is glorious tonight.",
              "Collect 5 Aurora Shards scattered on the roads, then meet me at Dawn Temple."] },
    { name: "Old Sef", x: 1290, y: 1960, color: "#6bcbef", hat: "#274b63",
      lines: ["The lagoon remembers every dawn, you know.",
              "Shards glow teal. Coins glow gold. Both worth the detour."] },
    { name: "Pippa", x: 3380, y: 820, color: "#a8e063", hat: "#3f6212",
      lines: ["My kite flew to the observatory yesterday. Again.",
              "Try the Wind Cart — it is faster than your feet and twice as fun."] },
    { name: "Dr. Nova", x: 2560, y: 1680, color: "#9fd8ff", hat: "#1e3a5f",
      lines: ["Aurora ribbons peak at the festival. Science says: wow.",
              "The Dawn Temple is south-east. Take the long road and enjoy it."] },
    { name: "Sister Alba", x: 3050, y: 2540, color: "#ffd166", hat: "#7c4a12",
      lines: ["Courier! The shards, the silk, the lamp — everything is ready.",
              "Light the Dawn Lantern and let the festival begin!"] }
  ],
  vehicles: [
    { id: "scooter", name: "Sun Scooter", x: 900, y: 1620, speed: 430, color: "#ffcf5c", emoji: "🛵", water: false },
    { id: "cart", name: "Wind Cart", x: 1900, y: 1420, speed: 560, color: "#8be08b", emoji: "🛺", water: false },
    { id: "jeep", name: "Dune Jeep", x: 2600, y: 1380, speed: 700, color: "#ff8f6b", emoji: "🚙", water: false },
    { id: "skiff", name: "Lagoon Skiff", x: 1080, y: 2140, speed: 520, color: "#6bcbef", emoji: "⛵", water: true }
  ],
  // Six-stage courier quest chain across the whole island.
  quests: [
    { title: "A Parcel for the Market", giver: "Captain Lio", target: "market",
      text: "Pick up Lio's parcel at Lantern Harbor, deliver it to Mira at Driftwood Market." },
    { title: "Lamp Oil Before Dusk", giver: "Mira the Trader", target: "lighthouse",
      text: "Carry lamp oil east to Keeper Bram at the Aurora Lighthouse." },
    { title: "Five Aurora Shards", giver: "Keeper Bram", target: "shards",
      text: "Collect 5 glowing Aurora Shards scattered along the roads." },
    { title: "South to the Temple", giver: "Keeper Bram", target: "temple",
      text: "Take the long road south to Dawn Temple. Sister Alba is waiting." },
    { title: "Light the Dawn Lantern", giver: "Sister Alba", target: "lantern",
      text: "Stand at the Dawn Lantern and press E to begin the Festival of First Light." },
    { title: "Festival of First Light", giver: "Sister Alba", target: "done",
      text: "The festival is lit! Free-roam the atoll, gather coins, discover every landmark." }
  ]
};

// Deterministic scatter so every run of the game looks the same.
function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pointInCoast(x, y) {
  const pts = WORLD.coast;
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function inLake(x, y) {
  const l = WORLD.lake;
  const dx = (x - l.x) / l.rx, dy = (y - l.y) / l.ry;
  return dx * dx + dy * dy < 1;
}

function buildScatter() {
  const rnd = mulberry(20261224);
  const trees = [], rocks = [], flowers = [], houses = [], coins = [], shards = [];
  let guard = 0;
  while (trees.length < 230 && guard++ < 20000) {
    const x = 300 + rnd() * 3800, y = 260 + rnd() * 2700;
    if (!pointInCoast(x, y) || inLake(x, y)) continue;
    if (WORLD.landmarks.some((l) => Math.hypot(l.x - x, l.y - y) < 190)) continue;
    trees.push({ x, y, s: 0.55 + rnd() * 0.65, hue: rnd() });
  }
  guard = 0;
  while (rocks.length < 90 && guard++ < 8000) {
    const x = 300 + rnd() * 3800, y = 260 + rnd() * 2700;
    if (!pointInCoast(x, y)) continue;
    rocks.push({ x, y, s: 0.6 + rnd() * 1.3, rot: rnd() * Math.PI });
  }
  guard = 0;
  while (flowers.length < 420 && guard++ < 20000) {
    const x = 300 + rnd() * 3800, y = 260 + rnd() * 2700;
    if (!pointInCoast(x, y) || inLake(x, y)) continue;
    flowers.push({ x, y, c: ["#ffd166", "#ff8fab", "#c3a6ff", "#ffffff"][Math.floor(rnd() * 4)] });
  }
  // Houses cluster around the harbor, market and temple.
  const towns = [[760, 1560, 14], [1750, 1330, 16], [3050, 2620, 10], [3480, 1500, 6], [1500, 2620, 7]];
  for (const [cx, cy, n] of towns) {
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, r = 90 + rnd() * 260;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.72;
      if (!pointInCoast(x, y) || inLake(x, y)) continue;
      houses.push({ x, y, w: 54 + rnd() * 40, roof: ["#c8553d", "#588157", "#3d7ea6", "#bc6c25"][Math.floor(rnd() * 4)] });
    }
  }
  // Coins sprinkled along every road, shards at scenic detours.
  for (const road of WORLD.roads) {
    for (let i = 0; i < road.length - 1; i++) {
      const [x1, y1] = road[i], [x2, y2] = road[i + 1];
      const steps = Math.floor(Math.hypot(x2 - x1, y2 - y1) / 150);
      for (let s = 1; s < steps; s++) {
        if (rnd() < 0.45) continue;
        coins.push({ x: x1 + ((x2 - x1) * s) / steps + (rnd() - 0.5) * 60,
                     y: y1 + ((y2 - y1) * s) / steps + (rnd() - 0.5) * 60, taken: false });
      }
    }
  }
  const shardSpots = [[2150, 700], [3450, 830], [1280, 1880], [2500, 1820], [1050, 2420],
                      [760, 1420], [1750, 1200], [3050, 2480], [1500, 2500], [3480, 1620]];
  for (const [x, y] of shardSpots) shards.push({ x, y, taken: false });
  return { trees, rocks, flowers, houses, coins, shards };
}

if (typeof module !== "undefined") module.exports = { WORLD, buildScatter, pointInCoast, inLake };
