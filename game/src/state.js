// One voyage, one state object. Systems read and write G; nothing hides elsewhere.
import { buildDecor, buildPickups, BEACONS } from "./world.js";

export const G = {
  mode: "title",            // title | play | help | map | pause | dialogue | win
  prevMode: "play",
  time: 0,                  // seconds since the voyage began
  dayT: 0.34,               // 0..1 through the day; starts in golden morning
  wind: { angle: -0.6, strength: 0.7 },
  camera: { x: 760, y: 2560, zoom: 1 },
  player: {
    x: 800, y: 2600, vx: 0, vy: 0, face: -Math.PI / 2, walkPhase: 0,
    hearts: 5, stamina: 1, aboard: false, hurtT: 0,
  },
  boat: { x: 1090, y: 2840, vx: 0, vy: 0, angle: 0.15, hull: 5, sail: 0 },
  embers: 1, charts: 0, wood: 0,
  beaconsLit: new Set(),
  discovered: new Set(),
  talked: new Set(),
  questStage: 0,
  objective: null,          // { x, y, label }
  dialogue: null,           // { person, line }
  toast: null,              // { title, body, t }
  squalls: [],
  particles: [],
  decor: buildDecor(),
  pickups: buildPickups(),
  muted: false,
  startedAt: 0,
  finishedIn: 0,
  shot: null,
  keys: new Set(),
  mouse: { x: 0, y: 0, down: false },
  routeMarker: null,
};

export function resetVoyage() {
  G.mode = "play";
  G.time = 0;
  G.dayT = 0.34;
  G.player = { x: 800, y: 2600, vx: 0, vy: 0, face: -Math.PI / 2, walkPhase: 0, hearts: 5, stamina: 1, aboard: false, hurtT: 0 };
  G.boat = { x: 1090, y: 2840, vx: 0, vy: 0, angle: 0.15, hull: 5, sail: 0 };
  G.embers = 1; G.charts = 0; G.wood = 0;
  G.beaconsLit = new Set();
  G.discovered = new Set();
  G.talked = new Set();
  G.questStage = 0;
  G.dialogue = null; G.toast = null; G.routeMarker = null;
  G.pickups = buildPickups();
  G.squalls = [
    { x: 3000, y: 1500, r: 330, vx: -14, vy: 9 },
    { x: 1500, y: 900, r: 280, vx: 11, vy: 13 },
    { x: 4300, y: 2100, r: 360, vx: -9, vy: -12 },
  ];
  G.startedAt = performance.now();
}

export const beaconById = (id) => BEACONS.find((b) => b.id === id);
export const allLit = () => G.beaconsLit.size >= BEACONS.length;

export function showToast(title, body) {
  G.toast = { title, body, t: 0 };
}
