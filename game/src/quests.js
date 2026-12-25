// The voyage in chapters: talk, sail, climb, light, come home.
// The objective always points somewhere real, so the gold route never lies.
import { G, allLit, showToast } from "./state.js";
import { BEACONS, HOME, PEOPLE } from "./world.js";
import { chime } from "./audio.js";

export function currentObjective() {
  if (!G.talked.has("mara")) {
    const mara = PEOPLE[0];
    return { x: mara.x, y: mara.y, label: "Talk to Keeper Mara", chapter: "Chapter I — The Cold Coast" };
  }
  if (!allLit()) {
    let best = null, bd = 1e18;
    for (const b of BEACONS) {
      if (G.beaconsLit.has(b.id)) continue;
      const d = Math.hypot(b.x - G.player.x, b.y - G.player.y);
      if (d < bd) { bd = d; best = b; }
    }
    const need = G.embers < 1 ? " — find a Sun Ember first" : "";
    return {
      x: best.x, y: best.y,
      label: `Relight the ${best.name} (${G.beaconsLit.size}/5)${need}`,
      chapter: G.beaconsLit.size === 0 ? "Chapter II — First Light" : "Chapter III — The Coast Remembers",
    };
  }
  return { x: HOME.x, y: HOME.y, label: "Come home to the lighthouse", chapter: "Chapter IV — Tideline" };
}

export function lightBeacon(beacon) {
  if (G.beaconsLit.has(beacon.id)) return false;
  if (G.embers < 1) {
    showToast("The beacon is cold", "It needs one Sun Ember. Glowing embers wash up along every shore.");
    return false;
  }
  G.embers -= 1;
  G.beaconsLit.add(beacon.id);
  chime(660); setTimeout(() => chime(990), 140); setTimeout(() => chime(1320), 300);
  for (let i = 0; i < 90; i++) {
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 190;
    G.particles.push({
      x: beacon.x, y: beacon.y - 90, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70,
      life: 1.4 + Math.random(), t: 0, color: ["#ffd97a", "#ffb347", "#fff3c4"][i % 3], size: 2.5 + Math.random() * 3,
    });
  }
  if (allLit()) {
    showToast("All five beacons burn", "The whole coast can see itself again. Sail home, Wren.");
  } else {
    showToast(`${beacon.name} relit`, `${G.beaconsLit.size} of 5 beacons burn. The route redraws itself.`);
  }
  return true;
}

export function talkTo(person) {
  G.talked.add(person.id);
  G.dialogue = { person, line: 0 };
  G.mode = "dialogue";
  chime(520);
}

export function advanceDialogue() {
  if (!G.dialogue) return;
  G.dialogue.line += 1;
  if (G.dialogue.line >= G.dialogue.person.lines.length) {
    const wasMara = G.dialogue.person.id === "mara";
    G.dialogue = null;
    G.mode = "play";
    if (wasMara && G.questStage === 0) {
      G.questStage = 1;
      showToast("The Tideline is yours", "Board the boat at the shore (E). The gold route leads to the nearest cold beacon.");
    }
  } else {
    chime(560 + G.dialogue.line * 40);
  }
}

export function collectPickup(p) {
  p.taken = true;
  if (p.kind === "ember") { G.embers += 1; showToast("Sun Ember", `Warm as a held hand. You carry ${G.embers}.`); chime(880); }
  if (p.kind === "chart") { G.charts += 1; showToast("Star Chart recovered", `${G.charts} of 10 pages of the Sunken Atlas.`); chime(1040); }
  if (p.kind === "wood") { G.wood += 1; showToast("Driftwood", `Good for patching a hull (R aboard). You carry ${G.wood}.`); chime(440); }
}

export function checkDiscoveries(discoveries) {
  for (const d of discoveries) {
    if (G.discovered.has(d.name)) continue;
    if (Math.hypot(d.x - G.player.x, d.y - G.player.y) < 260) {
      G.discovered.add(d.name);
      showToast(`Discovered — ${d.name}`, d.note);
      chime(740); setTimeout(() => chime(1100), 160);
    }
  }
}
