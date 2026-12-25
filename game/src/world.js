// The archipelago of the Sunken Atlas: islands, landmarks, beacons, people.
// Everything is placed by hand so the map, the route and the horizon agree.

export const WORLD = { w: 5400, h: 3500 };

// biome: meadow | pine | sand | rock | snow | ember | market | home
export const ISLANDS = [
  { name: "Lantern Cay",     x: 760,  y: 2620, r: 430, biome: "home",   seed: 11 },
  { name: "Gullmarket",      x: 1750, y: 2250, r: 470, biome: "market", seed: 23 },
  { name: "Pinewhisper Isle",x: 1250, y: 1050, r: 520, biome: "pine",   seed: 37 },
  { name: "Emberfall",       x: 2750, y: 760,  r: 560, biome: "ember",  seed: 41 },
  { name: "Whalebone Shoal", x: 3300, y: 2050, r: 430, biome: "sand",   seed: 53 },
  { name: "Clocktide Rock",  x: 4350, y: 1150, r: 500, biome: "rock",   seed: 67 },
  { name: "Frostmere",       x: 4650, y: 2750, r: 540, biome: "snow",   seed: 71 },
  { name: "Meadowmere",      x: 2500, y: 2950, r: 460, biome: "meadow", seed: 83 },
  { name: "Saffron Dunes",   x: 3950, y: 3050, r: 380, biome: "sand",   seed: 97 },
  { name: "Tern's Rest",     x: 650,  y: 650,  r: 340, biome: "meadow", seed: 103 },
  { name: "The Hollow Crown",x: 3450, y: 420,  r: 330, biome: "rock",   seed: 109 },
  { name: "Bramblewick",     x: 2050, y: 1500, r: 300, biome: "pine",   seed: 127 },
];

// Five cold beacons. Lighting all five, then coming home, ends the voyage.
export const BEACONS = [
  { id: "gull",   name: "Gullmarket Beacon",  island: "Gullmarket",       x: 1905, y: 2055 },
  { id: "pine",   name: "Pinewhisper Beacon", island: "Pinewhisper Isle", x: 1330, y: 880 },
  { id: "ember",  name: "Emberfall Beacon",   island: "Emberfall",        x: 2920, y: 620 },
  { id: "clock",  name: "Clocktide Beacon",   island: "Clocktide Rock",   x: 4480, y: 980 },
  { id: "frost",  name: "Frostmere Beacon",   island: "Frostmere",        x: 4780, y: 2560 },
];

export const HOME = { x: 760, y: 2480, name: "The Home Lighthouse" };

// Named places that reward sailing off the route.
export const DISCOVERIES = [
  { name: "The Singing Arch",   x: 1500, y: 1750, note: "Wind through the stone arch hums a low, kind note." },
  { name: "Whalebone Cathedral",x: 3300, y: 1980, note: "Ribs of some gentle giant, older than every chart." },
  { name: "The Hollow Crown",   x: 3450, y: 420,  note: "A crater lake that mirrors the sky upside down." },
  { name: "Tern's Rest",        x: 650,  y: 650,  note: "Ten thousand terns, one very patient post." },
  { name: "Saffron Dunes",      x: 3950, y: 3050, note: "The sand smells faintly of spice and rain." },
  { name: "Bramblewick Hollow", x: 2050, y: 1500, note: "Blackberries big as plums. The foxes allow it." },
  { name: "The Drowned Bell",   x: 2900, y: 1600, note: "Below the waves, something tolls when storms gather." },
  { name: "Meadowmere Stones",  x: 2500, y: 2950, note: "Standing stones. Their shadows point at beacons." },
];

export const PEOPLE = [
  { id: "mara", name: "Keeper Mara", role: "lighthouse keeper", x: 820, y: 2540, coat: "#c94f4f",
    lines: [
      "Wren. The five beacons went cold in one night, and the Atlas sank with them.",
      "Take the little boat, the Tideline. Sail where the gold route leads, walk where it ends.",
      "Each beacon needs one Sun Ember. They wash up glowing — pick up every one you see.",
      "Mind the squalls, love. And come home when the coast is lit again.",
    ] },
  { id: "odo", name: "Odo the Chandler", role: "Gullmarket stallholder", x: 1680, y: 2220, coat: "#e0a458",
    lines: [
      "Charts! Rope! Pickled everything! Oh — it's the keeper's kid.",
      "Your beacon's up the hill, past my cousin's stall. Mind the gulls, they invoice.",
      "Sail with the wind at your back and the Tideline fairly flies. Shift to trim the sail.",
    ] },
  { id: "sella", name: "Sella Pinewise", role: "forester of Pinewhisper", x: 1180, y: 1120, coat: "#4f7d5a",
    lines: [
      "The pines stopped whispering the night the light went out.",
      "Embers gather where the old paths end. Follow your lantern, not your hurry.",
      "If you find my brother's star charts, bring the sky back with you.",
    ] },
  { id: "brann", name: "Brann Emberhand", role: "smith of Emberfall", x: 2620, y: 860, coat: "#7a4a3a",
    lines: [
      "Volcano's polite today. Only muttering.",
      "A beacon lit with a true ember never gutters. Not even in a squall. Remember that.",
      "Driftwood patches a hull better than pride does. Collect both, use the wood.",
    ] },
  { id: "tick", name: "Old Tick", role: "Clocktide bell-ringer", x: 4280, y: 1220, coat: "#5a6b8a",
    lines: [
      "I ring the hours the tide forgot. Six, nine, whenever.",
      "The tower clock runs backwards since the dark. Light the beacon and let's see.",
      "Storms circle here like gulls round chips. Watch the water darken.",
    ] },
  { id: "yuki", name: "Yuki of Frostmere", role: "ice fisher", x: 4550, y: 2820, coat: "#7fb3c8",
    lines: [
      "Fish under ice, stars over it. We manage.",
      "Your scarf is famous here, Wren. The beacon misses you more.",
      "When all five burn, the whole coast will see itself again. Go on, then.",
    ] },
];

// Deterministic scatter so every visit (and every screenshot) agrees.
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

// Smooth island height: 0 = deep sea, ~0.45 = shoreline, 1 = summit.
export function heightAt(x, y) {
  let h = 0;
  for (const isle of ISLANDS) {
    const dx = x - isle.x, dy = (y - isle.y) * 1.18;
    const d = Math.hypot(dx, dy) / isle.r;
    if (d < 1.35) {
      const wobble = 0.10 * Math.sin(Math.atan2(dy, dx) * 3 + isle.seed);
      const t = Math.max(0, 1 - (d + wobble * d) ** 2);
      h = Math.max(h, t ** 1.35);
    }
  }
  return h;
}

export const isLand = (x, y) => heightAt(x, y) > 0.30;
export const isShallow = (x, y) => heightAt(x, y) > 0.10;

export function nearestIsland(x, y) {
  let best = null, bd = 1e9;
  for (const isle of ISLANDS) {
    const d = Math.hypot(x - isle.x, y - isle.y) - isle.r;
    if (d < bd) { bd = d; best = isle; }
  }
  return { island: best, shoreDistance: bd };
}

// Decorations are generated once per island: trees, rocks, flowers, houses.
export function buildDecor() {
  const decor = [];
  for (const isle of ISLANDS) {
    const rand = rng(isle.seed * 7919);
    const trees = isle.biome === "pine" ? 90 : isle.biome === "snow" ? 46 : isle.biome === "sand" ? 12 : 54;
    for (let i = 0; i < trees; i++) {
      const a = rand() * Math.PI * 2, rr = Math.sqrt(rand()) * isle.r * 0.82;
      const x = isle.x + Math.cos(a) * rr, y = isle.y + Math.sin(a) * rr * 0.85;
      if (heightAt(x, y) > 0.38) decor.push({ kind: "tree", x, y, s: 0.75 + rand() * 0.8, biome: isle.biome, sway: rand() * 6.28 });
    }
    for (let i = 0; i < 26; i++) {
      const a = rand() * Math.PI * 2, rr = Math.sqrt(rand()) * isle.r * 0.9;
      const x = isle.x + Math.cos(a) * rr, y = isle.y + Math.sin(a) * rr * 0.85;
      const h = heightAt(x, y);
      if (h > 0.33) decor.push({ kind: rand() < 0.45 ? "rock" : "flower", x, y, s: 0.6 + rand(), hue: rand() });
    }
    if (["market", "home", "meadow", "snow"].includes(isle.biome)) {
      const houses = isle.biome === "market" ? 9 : 4;
      for (let i = 0; i < houses; i++) {
        const a = (i / houses) * Math.PI * 2 + rand() * 0.5;
        const rr = isle.r * (0.34 + rand() * 0.3);
        const x = isle.x + Math.cos(a) * rr, y = isle.y + Math.sin(a) * rr * 0.85;
        if (heightAt(x, y) > 0.42) decor.push({ kind: "house", x, y, s: 0.85 + rand() * 0.5, hue: rand(), market: isle.biome === "market" });
      }
    }
  }
  decor.sort((a, b) => a.y - b.y);
  return decor;
}

// Pickups: Sun Embers (beacon fuel), Star Charts (collectibles), Driftwood (repairs).
export function buildPickups() {
  const pickups = [];
  const emberSpots = [
    [980, 2380], [1560, 2020], [1080, 820], [2380, 980], [3050, 1850], [4120, 1420],
    [4420, 2420], [2280, 2720], [3720, 2820], [820, 520], [1980, 1320], [3380, 560],
  ];
  emberSpots.forEach(([x, y], i) => pickups.push({ kind: "ember", id: "ember" + i, x, y, taken: false }));
  const chartSpots = [
    [640, 2820], [1850, 2480], [1420, 1280], [2560, 560], [3520, 2220],
    [4580, 1340], [4860, 2920], [2660, 3120], [560, 780], [2180, 1620],
  ];
  chartSpots.forEach(([x, y], i) => pickups.push({ kind: "chart", id: "chart" + i, x, y, taken: false }));
  const woodSpots = [
    [1180, 2520], [2050, 1980], [920, 1420], [3180, 1080], [3820, 1760],
    [4920, 2380], [1620, 2820], [4280, 3200], [760, 980], [2960, 2520],
  ];
  woodSpots.forEach(([x, y], i) => pickups.push({ kind: "wood", id: "wood" + i, x, y, taken: false }));
  return pickups;
}
