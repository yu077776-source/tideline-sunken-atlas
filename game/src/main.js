// TIDELINE — The Sunken Atlas. Boot, input, simulation, and the voyage loop.
// Walk the islands, sail between landmarks, relight five beacons, come home.
import { G, resetVoyage, showToast, allLit } from "./state.js";
import { WORLD, BEACONS, HOME, PEOPLE, DISCOVERIES, isLand, heightAt } from "./world.js";
import { buildTerrain, drawWorld } from "./render.js";
import { drawHud, drawTitle, helpCloseHit } from "./hud.js";
import { currentObjective, lightBeacon, talkTo, advanceDialogue, collectPickup, checkDiscoveries } from "./quests.js";
import { startAudio, setMuted, chime, thud } from "./audio.js";

G.people = PEOPLE;
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
let view = { w: 1280, h: 720 };

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  view = { w: window.innerWidth, h: window.innerHeight };
  canvas.width = Math.round(view.w * dpr);
  canvas.height = Math.round(view.h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  G.camera.zoom = Math.max(0.62, Math.min(1.25, view.h / 880));
}
window.addEventListener("resize", resize);
resize();
buildTerrain();
resetVoyage();
G.mode = "title";
G.camera.x = 980; G.camera.y = 2420;

// ---- Screenshot poses: real renders of this code, staged for the dossier ----
const params = new URLSearchParams(location.search);
const shot = params.get("shot");
if (shot) {
  G.shot = shot;
  G.talked.add("mara");
  G.questStage = 1;
  if (shot === "cover") {
    // Sailing the gold route toward Gullmarket at golden morning.
    G.mode = "play"; G.dayT = 0.38;
    G.beaconsLit.add("gull"); G.beaconsLit.add("pine");
    G.player.aboard = true;
    G.boat.x = 2050; G.boat.y = 1250; G.boat.angle = -0.62; G.boat.vx = 130; G.boat.vy = -92;
    G.player.x = G.boat.x; G.player.y = G.boat.y;
    G.embers = 3; G.charts = 4; G.wood = 1;
    G.camera.x = 2500; G.camera.y = 950; G.camera.zoom = 0.66;
    G.squalls = [{ x: 900, y: 700, r: 280, vx: 0, vy: 0 }];
  } else if (shot === "map") {
    G.mode = "map"; G.dayT = 0.40;
    G.player.aboard = true;
    G.boat.x = 2350; G.boat.y = 1980; G.boat.angle = -0.7;
    G.player.x = G.boat.x; G.player.y = G.boat.y;
    G.beaconsLit.add("gull"); G.beaconsLit.add("pine");
    G.embers = 2; G.charts = 4;
    G.discovered.add("The Singing Arch"); G.discovered.add("Bramblewick Hollow");
    G.camera.x = 2350; G.camera.y = 1980;
  } else if (shot === "island") {
    // Ashore in Gullmarket, mid-conversation, beacon above the stalls.
    G.mode = "play"; G.dayT = 0.50;
    G.player.x = 1615; G.player.y = 2285; G.player.face = -2.4;
    G.boat.x = 1390; G.boat.y = 2520; G.boat.angle = -0.8;
    G.embers = 2; G.charts = 1;
    G.camera.x = 1720; G.camera.y = 2200;
    talkTo(PEOPLE[1]);
  } else if (shot === "finale") {
    // Dusk, four beacons burning, sailing home under the beams.
    G.mode = "play"; G.dayT = 0.80;
    for (const b of BEACONS) if (b.id !== "frost") G.beaconsLit.add(b.id);
    G.player.aboard = true;
    G.boat.x = 1260; G.boat.y = 2780; G.boat.angle = 2.85; G.boat.vx = -120; G.boat.vy = 34;
    G.player.x = G.boat.x; G.player.y = G.boat.y;
    G.embers = 1; G.charts = 7; G.wood = 2;
    G.camera.x = 1040; G.camera.y = 2640; G.camera.zoom = 0.70;
  }
  G.objective = currentObjective();
}

// ---- Input ----
const KEYMAP = {
  KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down",
  KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right",
  ShiftLeft: "shift", ShiftRight: "shift",
};
window.addEventListener("keydown", (e) => {
  startAudio();
  if (KEYMAP[e.code]) { G.keys.add(KEYMAP[e.code]); e.preventDefault(); }
  if (e.repeat) return;
  handleKey(e.code);
});
window.addEventListener("keyup", (e) => { if (KEYMAP[e.code]) G.keys.delete(KEYMAP[e.code]); });
canvas.addEventListener("pointermove", (e) => { G.mouse.x = e.clientX; G.mouse.y = e.clientY; });
canvas.addEventListener("pointerdown", (e) => {
  startAudio();
  G.mouse.x = e.clientX; G.mouse.y = e.clientY; G.mouse.down = true;
  if (G.mode === "title") { beginVoyage(); return; }
  if (G.mode === "help") {
    if (helpCloseHit(view.w, view.h, e.clientX, e.clientY)) G.mode = "play";
    return;
  }
  if (G.mode === "dialogue") { advanceDialogue(); return; }
  if (G.mode === "map") { G.mode = "play"; return; }
  if (G.mode === "play") {
    // Click sets a gold route marker in the world.
    const wx = G.camera.x + (e.clientX - view.w / 2) / G.camera.zoom;
    const wy = G.camera.y + (e.clientY - view.h / 2) / G.camera.zoom;
    G.routeMarker = { x: wx, y: wy };
    showToast("Route marked", "Your gold marker is on the chart. The quest route still leads to the beacon.");
    chime(700);
  }
});
window.addEventListener("pointerup", () => { G.mouse.down = false; });

function beginVoyage() {
  resetVoyage();
  G.mode = "play";
  showToast("Lantern Cay, dawn", "Keeper Mara is waiting by the lighthouse. Walk to her — WASD to move.");
}

function handleKey(code) {
  if (G.mode === "title") {
    if (code === "Enter" || code === "Space") beginVoyage();
    return;
  }
  if (code === "KeyN") { setMuted(!G.muted); showToast(G.muted ? "The sea, muted" : "The sea, audible", "Press N to toggle sound."); return; }
  if (G.mode === "help") {
    if (code === "KeyH" || code === "Escape" || code === "KeyP") G.mode = "play";
    return;
  }
  if (G.mode === "map") {
    if (code === "KeyM" || code === "Escape" || code === "KeyP") G.mode = "play";
    return;
  }
  if (G.mode === "pause") {
    if (code === "KeyP" || code === "Escape") G.mode = "play";
    else if (code === "Enter") beginVoyage();
    else if (code === "KeyH") G.mode = "help";
    else if (code === "KeyM") G.mode = "map";
    return;
  }
  if (G.mode === "win") {
    if (code === "Enter") beginVoyage();
    else if (code === "Escape") G.mode = "play";
    return;
  }
  if (G.mode === "dialogue") {
    if (code === "KeyE" || code === "Enter" || code === "Space") advanceDialogue();
    else if (code === "Escape") { G.dialogue = null; G.mode = "play"; }
    return;
  }
  // play
  if (code === "KeyH") G.mode = "help";
  else if (code === "KeyM") G.mode = "map";
  else if (code === "KeyP" || code === "Escape") G.mode = "pause";
  else if (code === "KeyE") interact();
  else if (code === "KeyR") repairHull();
}

// ---- Interaction: one button, context does the talking ----
function nearestInteractable() {
  const p = G.player;
  if (p.aboard) {
    // Can step ashore when land is close.
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 10) {
      const x = G.boat.x + Math.cos(a) * 86, y = G.boat.y + Math.sin(a) * 86;
      if (isLand(x, y)) return { kind: "ashore", x, y, label: "E — step ashore" };
    }
    return null;
  }
  for (const person of PEOPLE) {
    if (Math.hypot(person.x - p.x, person.y - p.y) < 92)
      return { kind: "talk", person, label: `E — talk to ${person.name}` };
  }
  for (const b of BEACONS) {
    if (!G.beaconsLit.has(b.id) && Math.hypot(b.x - p.x, b.y - p.y) < 104)
      return { kind: "beacon", beacon: b, label: G.embers > 0 ? `E — light the ${b.name} (1 ember)` : `${b.name} needs a Sun Ember` };
  }
  if (Math.hypot(G.boat.x - p.x, G.boat.y - p.y) < 128)
    return { kind: "board", label: "E — board the Tideline ⛵" };
  if (allLit() && Math.hypot(HOME.x - p.x, HOME.y - p.y) < 150)
    return { kind: "home", label: "E — come home" };
  return null;
}

function interact() {
  const near = nearestInteractable();
  if (!near) return;
  if (near.kind === "talk") talkTo(near.person);
  else if (near.kind === "beacon") lightBeacon(near.beacon);
  else if (near.kind === "board") {
    G.player.aboard = true;
    showToast("Aboard the Tideline", "W/S sail and brake · A/D steer · Shift trim for speed · E step ashore.");
    chime(600);
  } else if (near.kind === "ashore") {
    G.player.aboard = false;
    G.player.x = near.x; G.player.y = near.y;
    G.player.vx = 0; G.player.vy = 0;
    chime(500);
  } else if (near.kind === "home") finishVoyage();
}

function repairHull() {
  if (!G.player.aboard) return;
  if (G.boat.hull >= 5) { showToast("Hull sound", "The Tideline needs no patching."); return; }
  if (G.wood < 1) { showToast("No driftwood", "Pale driftwood washes up on every shore."); return; }
  G.wood -= 1;
  G.boat.hull = Math.min(5, G.boat.hull + 2);
  showToast("Hull patched", `Driftwood and tar. Hull ${G.boat.hull}/5.`);
  chime(520);
}

function finishVoyage() {
  G.finishedIn = G.time;
  G.mode = "win";
  chime(660); setTimeout(() => chime(880), 160); setTimeout(() => chime(1180), 340);
  for (let i = 0; i < 130; i++) {
    const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 240;
    G.particles.push({
      x: HOME.x, y: HOME.y - 160, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 90,
      life: 1.8 + Math.random(), t: 0,
      color: ["#ffd97a", "#ff8fab", "#7cc47c", "#8fd0e8"][i % 4], size: 3 + Math.random() * 3,
    });
  }
}

function hurt(amount, why) {
  const p = G.player;
  if (p.hurtT > 0) return;
  p.hurtT = 1.1;
  if (p.aboard) {
    G.boat.hull -= amount;
    thud();
    if (G.boat.hull <= 0) {
      showToast("The Tideline founders…", "You wash up at Lantern Cay. Mara patches the hull and says nothing unkind.");
      G.boat.hull = 5; p.hearts = Math.max(1, p.hearts - 1);
      G.boat.x = 1090; G.boat.y = 2840; G.boat.vx = 0; G.boat.vy = 0;
      p.x = 860; p.y = 2620; p.aboard = false;
    } else {
      showToast(why, `Hull ${G.boat.hull}/5. Patch with driftwood (R), or run for calm water.`);
    }
  } else {
    p.hearts -= amount;
    thud();
    if (p.hearts <= 0) {
      showToast("You wake at the lighthouse", "Mara's soup. A blanket. The beacons you lit still burn.");
      p.hearts = 5; p.x = 860; p.y = 2620;
    } else showToast(why, `Hearts ${p.hearts}/5.`);
  }
}

// ---- Simulation ----
function update(dt) {
  G.time += dt;
  G.dayT = (G.dayT + dt / 300) % 1; // a five-minute day
  G.wind.angle += Math.sin(G.time * 0.05) * 0.0006;
  G.wind.strength = 0.55 + 0.45 * Math.sin(G.time * 0.11 + 2);
  if (G.toast) { G.toast.t += dt; if (G.toast.t > 5.2) G.toast = null; }
  for (const p of G.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 130 * dt; p.vx *= 0.985; }
  G.particles = G.particles.filter((p) => p.t < p.life);
  for (const s of G.squalls) {
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.x < 300 || s.x > WORLD.w - 300) s.vx *= -1;
    if (s.y < 300 || s.y > WORLD.h - 300) s.vy *= -1;
  }
  if (G.mode !== "play") return;

  const p = G.player;
  p.hurtT = Math.max(0, p.hurtT - dt);
  const ix = (G.keys.has("right") ? 1 : 0) - (G.keys.has("left") ? 1 : 0);
  const iy = (G.keys.has("down") ? 1 : 0) - (G.keys.has("up") ? 1 : 0);

  if (p.aboard) {
    const b = G.boat;
    // Steering turns the bow; wind at your back is free speed.
    b.angle += ix * 1.55 * dt * (0.55 + Math.min(1, Math.hypot(b.vx, b.vy) / 180));
    const windBoost = Math.max(0, Math.cos(G.wind.angle - b.angle)) * 95 * G.wind.strength;
    const trim = G.keys.has("shift") ? 1.45 : 1;
    const thrust = iy < 0 ? (215 + windBoost) * trim : iy > 0 ? -95 : 26 + windBoost * 0.5;
    b.vx += Math.cos(b.angle) * thrust * dt;
    b.vy += Math.sin(b.angle) * thrust * dt;
    // Water drag + gentle drift toward wind
    b.vx *= Math.pow(0.42, dt); b.vy *= Math.pow(0.42, dt);
    b.vx += Math.cos(G.wind.angle) * 7 * dt;
    b.vy += Math.sin(G.wind.angle) * 7 * dt;
    const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
    if (heightAt(nx, ny) > 0.34) {
      // Shoal: bump, slow, small damage at speed.
      if (Math.hypot(b.vx, b.vy) > 150) hurt(1, "You ground on a shoal!");
      b.vx *= -0.22; b.vy *= -0.22;
    } else { b.x = nx; b.y = ny; }
    b.x = Math.max(70, Math.min(WORLD.w - 70, b.x));
    b.y = Math.max(70, Math.min(WORLD.h - 70, b.y));
    p.x = b.x; p.y = b.y; p.face = b.angle;
    // Spray at speed
    if (Math.hypot(b.vx, b.vy) > 170 && Math.random() < 0.55) {
      G.particles.push({
        x: b.x + Math.cos(b.angle) * 52, y: b.y + Math.sin(b.angle) * 52 + 8,
        vx: -b.vx * 0.25 + (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 50,
        life: 0.55, t: 0, color: "#eaf7fb", size: 2.6,
      });
    }
  } else {
    const sprinting = G.keys.has("shift") && p.stamina > 0.03 && (ix || iy);
    const speed = sprinting ? 305 : 196;
    if (sprinting) p.stamina = Math.max(0, p.stamina - dt * 0.34);
    else p.stamina = Math.min(1, p.stamina + dt * 0.22);
    const len = Math.hypot(ix, iy) || 1;
    const tx = (ix / len) * speed, ty = (iy / len) * speed;
    p.vx += (tx - p.vx) * Math.min(1, dt * 9);
    p.vy += (ty - p.vy) * Math.min(1, dt * 9);
    if (ix || iy) {
      p.face = Math.atan2(iy, ix);
      p.walkPhase += dt * (sprinting ? 13 : 9.5);
    }
    const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
    // Wren wades the shallows but won't swim the deep.
    if (heightAt(nx, p.y) > 0.16) p.x = nx;
    if (heightAt(p.x, ny) > 0.16) p.y = ny;
    p.x = Math.max(50, Math.min(WORLD.w - 50, p.x));
    p.y = Math.max(50, Math.min(WORLD.h - 50, p.y));
  }

  // Squalls bite
  for (const s of G.squalls) {
    if (Math.hypot(s.x - p.x, s.y - p.y) < s.r * 0.82) {
      if (Math.random() < dt * 0.55) hurt(1, p.aboard ? "The squall tears at the sail!" : "The squall soaks you through!");
      if (p.aboard) { G.boat.vx += (Math.random() - 0.5) * 130 * dt * 8; G.boat.vy += (Math.random() - 0.5) * 130 * dt * 8; }
    }
  }

  // Pickups (walk or sail over them)
  for (const item of G.pickups) {
    if (!item.taken && Math.hypot(item.x - p.x, item.y - p.y) < 54) collectPickup(item);
  }
  if (!G.shot) checkDiscoveries(DISCOVERIES);

  // Coming home with every beacon lit, by boat or on foot.
  if (allLit() && Math.hypot(HOME.x - p.x, HOME.y - p.y) < 210 && G.mode === "play") {
    // Prompt handles the final step; auto-finish only when truly at the door.
    if (Math.hypot(HOME.x - p.x, HOME.y - p.y) < 96 && !p.aboard) finishVoyage();
  }

  G.objective = currentObjective();
  statusEl.textContent = `${G.objective.label}. Beacons ${G.beaconsLit.size} of 5.`;
}

// Camera drifts toward the player, looking a little way ahead.
function updateCamera(dt) {
  if (G.mode === "title") {
    G.camera.x = 1050 + Math.sin(G.time * 0.07) * 260;
    G.camera.y = 2380 + Math.cos(G.time * 0.05) * 130;
    return;
  }
  if (G.shot) return; // staged poses hold their frame
  const p = G.player;
  const lookX = p.x + (p.aboard ? G.boat.vx * 0.55 : p.vx * 0.35);
  const lookY = p.y + (p.aboard ? G.boat.vy * 0.55 : p.vy * 0.35);
  const k = Math.min(1, dt * 3.2);
  G.camera.x += (lookX - G.camera.x) * k;
  G.camera.y += (lookY - G.camera.y) * k;
  const marginX = view.w / G.camera.zoom / 2, marginY = view.h / G.camera.zoom / 2;
  G.camera.x = Math.max(marginX * 0.55, Math.min(WORLD.w - marginX * 0.55, G.camera.x));
  G.camera.y = Math.max(marginY * 0.55, Math.min(WORLD.h - marginY * 0.55, G.camera.y));
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  updateCamera(dt);
  drawWorld(ctx, view);
  if (G.mode === "title") drawTitle(ctx, view.w, view.h);
  else {
    const near = G.mode === "play" ? nearestInteractable() : null;
    drawHud(ctx, view, near ? near.label : null);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- Headless self-test: plays the voyage's spine and reports in the DOM ----
if (params.get("autotest")) {
  const results = [];
  const check = (name, ok) => results.push(`${ok ? "PASS" : "FAIL"} ${name}`);
  const step = (seconds) => { for (let t = 0; t < seconds; t += 1 / 60) { update(1 / 60); } };
  try {
    beginVoyage();
    check("voyage begins in play mode", G.mode === "play");
    // Walk to Mara and talk
    G.player.x = PEOPLE[0].x + 40; G.player.y = PEOPLE[0].y;
    interact();
    check("dialogue opens", G.mode === "dialogue");
    let guard = 0;
    while (G.mode === "dialogue" && guard++ < 12) advanceDialogue();
    check("dialogue closes back to play", G.mode === "play" && G.talked.has("mara"));
    // Help opens and closes three ways
    handleKey("KeyH"); check("help opens", G.mode === "help");
    handleKey("Escape"); check("help closes with Esc", G.mode === "play");
    handleKey("KeyH"); check("help reopens", G.mode === "help");
    if (helpCloseHit(view.w, view.h, view.w / 2 + 680 / 2 - 38, view.h / 2 - 560 / 2 + 38)) G.mode = "play";
    check("help close button hit-tests", G.mode === "play");
    // Map opens and closes
    handleKey("KeyM"); check("chart opens", G.mode === "map");
    handleKey("KeyM"); check("chart closes", G.mode === "play");
    // Board and sail
    G.player.x = G.boat.x - 60; G.player.y = G.boat.y;
    interact();
    check("boards the boat", G.player.aboard === true);
    const startX = G.boat.x;
    G.keys.add("up"); G.keys.add("shift");
    step(3);
    G.keys.delete("up"); G.keys.delete("shift");
    check("boat sails under wind and trim", Math.hypot(G.boat.x - startX, G.boat.y - 2840) > 120);
    // Step ashore at Gullmarket and light its beacon
    G.boat.x = 1500; G.boat.y = 2380; G.boat.vx = 0; G.boat.vy = 0;
    G.player.x = G.boat.x; G.player.y = G.boat.y;
    interact();
    check("steps ashore", G.player.aboard === false);
    const gull = BEACONS[0];
    G.player.x = gull.x + 40; G.player.y = gull.y + 30;
    const embersBefore = G.embers;
    interact();
    check("beacon lights and spends an ember", G.beaconsLit.has("gull") && G.embers === embersBefore - 1);
    // Light the rest, come home, win screen
    G.embers = 9;
    for (const b of BEACONS.slice(1)) { G.player.x = b.x + 30; G.player.y = b.y + 20; interact(); }
    check("all five beacons lit", allLit());
    G.player.x = HOME.x + 30; G.player.y = HOME.y + 20;
    step(0.2);
    check("win screen on coming home", G.mode === "win");
    handleKey("Enter");
    check("restart from win screen", G.mode === "play" && G.beaconsLit.size === 0);
    // Pause round-trip
    handleKey("KeyP"); check("pause opens", G.mode === "pause");
    handleKey("KeyP"); check("pause resumes", G.mode === "play");
  } catch (err) {
    results.push("FAIL exception " + err.message);
  }
  const summary = results.join(" | ");
  document.title = "AUTOTEST " + summary;
  statusEl.textContent = "AUTOTEST " + summary;
  const pre = document.createElement("pre");
  pre.id = "autotest-results";
  pre.textContent = summary;
  document.body.appendChild(pre);
}
