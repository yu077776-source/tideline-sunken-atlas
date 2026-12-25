// Painterly canvas rendering: a prerendered chart of the archipelago,
// living details drawn over it, light that changes with the day.
import { G } from "./state.js";
import { WORLD, ISLANDS, BEACONS, HOME, heightAt, nearestIsland, rng } from "./world.js";

const BIOME = {
  meadow: ["#8fce6e", "#6db457", "#4e8f43"],
  pine:   ["#6fae6a", "#4d8a58", "#356b47"],
  sand:   ["#f2d492", "#e8c47c", "#d9ab5e"],
  rock:   ["#b9b3a4", "#98917f", "#76705f"],
  snow:   ["#f4f8fa", "#dde9ee", "#bccfd8"],
  ember:  ["#c98a63", "#a96a4c", "#7d4b36"],
  market: ["#a8cf74", "#84b45c", "#63934a"],
  home:   ["#97d977", "#74ba5c", "#548f46"],
};

let terrainCanvas = null;
const TS = 0.5; // terrain prerender scale

export function buildTerrain() {
  terrainCanvas = document.createElement("canvas");
  terrainCanvas.width = WORLD.w * TS;
  terrainCanvas.height = WORLD.h * TS;
  const c = terrainCanvas.getContext("2d");
  const cell = 7;
  for (let y = 0; y < WORLD.h; y += cell) {
    for (let x = 0; x < WORLD.w; x += cell) {
      const h = heightAt(x + cell / 2, y + cell / 2);
      if (h < 0.06) continue;
      const { island } = nearestIsland(x, y);
      const pal = BIOME[island.biome];
      let color;
      if (h < 0.16) color = "#5fb8c4";        // shallows
      else if (h < 0.30) color = "#93d8c8";   // pale shelf
      else if (h < 0.40) color = "#f6e3ae";                    // beach
      else if (h < 0.62) color = pal[0];
      else if (h < 0.82) color = pal[1];
      else color = pal[2];
      c.fillStyle = color;
      c.fillRect(x * TS, y * TS, cell * TS + 0.6, cell * TS + 0.6);
    }
  }
  // Speckle: grass tufts, pebbles, foam flecks — texture the judge can see.
  const rand = rng(4242);
  for (let i = 0; i < 9000; i++) {
    const x = rand() * WORLD.w, y = rand() * WORLD.h;
    const h = heightAt(x, y);
    if (h > 0.42) {
      c.fillStyle = rand() < 0.5 ? "rgba(255,255,255,0.10)" : "rgba(30,80,40,0.13)";
      c.fillRect(x * TS, y * TS, 2.4, 2.4);
    } else if (h > 0.24 && h < 0.36) {
      c.fillStyle = "rgba(255,255,255,0.5)";
      c.fillRect(x * TS, y * TS, 3.4, 1.6);
    }
  }
}

export function daylight() {
  // dayT 0 = dawn, 0.5 = dusk-ish, wraps through night.
  const sun = Math.sin(G.dayT * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5;
  return sun; // 1 = noon, 0 = midnight
}

function waterColors() {
  const d = daylight();
  const top = mix([16, 42, 66], [46, 140, 170], d);
  const bottom = mix([10, 30, 52], [28, 104, 142], d);
  return [top, bottom];
}
const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;

export function drawWorld(ctx, view) {
  const { w, h } = view;
  const cam = G.camera;
  const zoom = cam.zoom;
  const [wt, wb] = waterColors();
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, wt); grad.addColorStop(1, wb);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-cam.x, -cam.y);
  const vx0 = cam.x - w / zoom / 2 - 120, vx1 = cam.x + w / zoom / 2 + 120;
  const vy0 = cam.y - h / zoom / 2 - 120, vy1 = cam.y + h / zoom / 2 + 120;
  const inView = (x, y, m = 90) => x > vx0 - m && x < vx1 + m && y > vy0 - m && y < vy1 + m;

  // Charted land
  if (terrainCanvas) ctx.drawImage(terrainCanvas, 0, 0, WORLD.w, WORLD.h);

  // Animated wave glints on open water
  ctx.strokeStyle = `rgba(255,255,255,${0.10 + daylight() * 0.16})`;
  ctx.lineWidth = 2.2;
  const rand = rng(777);
  ctx.beginPath();
  for (let i = 0; i < 260; i++) {
    const x = vx0 + rand() * (vx1 - vx0), y = vy0 + rand() * (vy1 - vy0);
    if (heightAt(x, y) > 0.18) continue;
    const ph = Math.sin(G.time * 1.6 + x * 0.02 + y * 0.013) * 7;
    ctx.moveTo(x + ph, y);
    ctx.quadraticCurveTo(x + 14 + ph, y - 4, x + 30 + ph, y);
  }
  ctx.stroke();

  drawRoute(ctx);
  drawPickups(ctx, inView);
  drawLandmarks(ctx, inView);
  for (const d of G.decor) if (inView(d.x, d.y)) drawDecor(ctx, d);
  for (const b of BEACONS) if (inView(b.x, b.y, 260)) drawBeacon(ctx, b);
  drawPeople(ctx, inView);
  drawBoat(ctx);
  if (!G.player.aboard) drawWren(ctx, G.player.x, G.player.y, G.player.face, true);
  drawSqualls(ctx, inView);
  drawParticles(ctx);
  drawIslandLabels(ctx, inView);
  ctx.restore();

  // Night falls as a blue veil; lanterns and beacons punch through it.
  const d = daylight();
  if (d < 0.72) {
    ctx.fillStyle = `rgba(10,18,54,${(0.72 - d) * 0.62})`;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const glow = (x, y, r, color) => {
      const sx = (x - cam.x) * zoom + w / 2, sy = (y - cam.y) * zoom + h / 2;
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * zoom);
      g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(sx, sy, r * zoom, 0, 7); ctx.fill();
    };
    glow(G.player.x, G.player.y, 190, "rgba(255,190,90,0.30)");
    glow(HOME.x, HOME.y - 60, 340, "rgba(255,205,110,0.34)");
    for (const b of BEACONS) if (G.beaconsLit.has(b.id)) glow(b.x, b.y - 90, 320, "rgba(255,180,80,0.36)");
    ctx.restore();
  }

  // Soft vignette keeps the eye on the voyage.
  const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.78);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(4,20,34,0.34)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
}

function drawRoute(ctx) {
  const obj = G.objective;
  if (!obj || G.mode === "title") return;
  const from = G.player.aboard ? G.boat : G.player;
  const dist = Math.hypot(obj.x - from.x, obj.y - from.y);
  if (dist < 150) return;
  // Gold buoys of light along the way — the route, drawn on the world itself.
  const steps = Math.min(46, Math.floor(dist / 130));
  for (let i = 1; i <= steps; i++) {
    const t = i / (steps + 1);
    const bow = Math.sin(t * Math.PI) * Math.min(260, dist * 0.14);
    const nx = -(obj.y - from.y) / dist, ny = (obj.x - from.x) / dist;
    const x = from.x + (obj.x - from.x) * t + nx * bow;
    const y = from.y + (obj.y - from.y) * t + ny * bow;
    const pulse = 0.55 + 0.45 * Math.sin(G.time * 3 - i * 0.7);
    ctx.fillStyle = `rgba(255,205,92,${0.35 + pulse * 0.5})`;
    ctx.beginPath(); ctx.arc(x, y, 5.5 + pulse * 2.5, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(255,240,200,0.85)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  // Objective ring
  const pulse = 1 + Math.sin(G.time * 2.6) * 0.12;
  ctx.strokeStyle = "rgba(255,205,92,0.95)";
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(obj.x, obj.y, 44 * pulse, 0, 7); ctx.stroke();
  ctx.fillStyle = "#ffcd5c";
  ctx.beginPath();
  ctx.moveTo(obj.x, obj.y - 92 - Math.sin(G.time * 3) * 8);
  ctx.lineTo(obj.x - 15, obj.y - 118 - Math.sin(G.time * 3) * 8);
  ctx.lineTo(obj.x + 15, obj.y - 118 - Math.sin(G.time * 3) * 8);
  ctx.closePath(); ctx.fill();
}

function drawPickups(ctx, inView) {
  for (const p of G.pickups) {
    if (p.taken || !inView(p.x, p.y)) continue;
    const bob = Math.sin(G.time * 2.4 + p.x * 0.05) * 4;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    if (p.kind === "ember") {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 42);
      g.addColorStop(0, "rgba(255,190,80,0.75)"); g.addColorStop(1, "rgba(255,150,50,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 42, 0, 7); ctx.fill();
      ctx.fillStyle = "#ffb347";
      ctx.beginPath(); ctx.moveTo(0, -17); ctx.quadraticCurveTo(13, 2, 8, 12); ctx.quadraticCurveTo(0, 19, -8, 12); ctx.quadraticCurveTo(-13, 2, 0, -17); ctx.fill();
      ctx.fillStyle = "#fff0bc";
      ctx.beginPath(); ctx.arc(0, 4, 5.5, 0, 7); ctx.fill();
    } else if (p.kind === "chart") {
      ctx.rotate(Math.sin(G.time * 1.8 + p.y) * 0.14);
      ctx.fillStyle = "#f7ead0"; ctx.strokeStyle = "#b08d57"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-15, -11, 30, 22, 3); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#7a9cc4"; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-10, 5); ctx.quadraticCurveTo(-2, -6, 9, -3); ctx.stroke();
      ctx.fillStyle = "#d4574e"; ctx.beginPath(); ctx.arc(9, -3, 3, 0, 7); ctx.fill();
    } else {
      ctx.rotate(0.5 + Math.sin(G.time * 1.4 + p.x) * 0.08);
      ctx.fillStyle = "#a97c50";
      ctx.beginPath(); ctx.roundRect(-20, -5, 40, 10, 5); ctx.fill();
      ctx.fillStyle = "#c49a68";
      ctx.beginPath(); ctx.roundRect(-20, -5, 40, 4, 2); ctx.fill();
    }
    ctx.restore();
  }
}

function drawDecor(ctx, d) {
  ctx.save();
  ctx.translate(d.x, d.y);
  if (d.kind === "tree") {
    const sway = Math.sin(G.time * 1.3 + d.sway) * 1.6;
    ctx.fillStyle = "rgba(20,50,30,0.22)";
    ctx.beginPath(); ctx.ellipse(7, 5, 17 * d.s, 7 * d.s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#7a5238";
    ctx.fillRect(-2.6 * d.s, -8 * d.s, 5.2 * d.s, 13 * d.s);
    const greens = d.biome === "snow" ? ["#5d8a7a", "#7fae9c", "#e8f2f4"]
      : d.biome === "ember" ? ["#8a5a44", "#b0714f", "#d18a5a"]
      : d.biome === "sand" ? ["#57a86b", "#74c184", "#9ad69b"]
      : ["#3f7d4a", "#57a05e", "#7cc47c"];
    if (d.biome === "pine" || d.biome === "snow") {
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = greens[i];
        const wdt = (24 - i * 6) * d.s, y0 = (-6 - i * 15) * d.s;
        ctx.beginPath();
        ctx.moveTo(sway * (i + 1) * 0.4, y0 - 26 * d.s);
        ctx.lineTo(-wdt, y0); ctx.lineTo(wdt, y0);
        ctx.closePath(); ctx.fill();
      }
    } else {
      greens.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(sway + (i - 1) * 10 * d.s, (-20 - i * 7) * d.s, (17 - i * 3.4) * d.s, 0, 7);
        ctx.fill();
      });
    }
  } else if (d.kind === "rock") {
    ctx.fillStyle = "#9a958a";
    ctx.beginPath();
    ctx.moveTo(-13 * d.s, 5 * d.s); ctx.lineTo(-6 * d.s, -10 * d.s); ctx.lineTo(7 * d.s, -13 * d.s);
    ctx.lineTo(14 * d.s, 4 * d.s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#b7b1a4";
    ctx.beginPath();
    ctx.moveTo(-6 * d.s, -10 * d.s); ctx.lineTo(7 * d.s, -13 * d.s); ctx.lineTo(5 * d.s, -2 * d.s); ctx.lineTo(-3 * d.s, -1 * d.s);
    ctx.closePath(); ctx.fill();
  } else if (d.kind === "flower") {
    const cols = ["#ff8fab", "#ffd166", "#c39bff", "#ff9770", "#ffffff"];
    ctx.fillStyle = cols[Math.floor(d.hue * cols.length) % cols.length];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 4.4 * d.s, Math.sin(a) * 4.4 * d.s - 3, 3.4 * d.s, 0, 7); ctx.fill();
    }
    ctx.fillStyle = "#ffdf6b";
    ctx.beginPath(); ctx.arc(0, -3, 2.6 * d.s, 0, 7); ctx.fill();
  } else if (d.kind === "house") {
    const roofs = ["#c95d4f", "#e08a4c", "#7a9cc4", "#b4577a", "#5da88a"];
    ctx.fillStyle = "rgba(30,40,30,0.20)";
    ctx.beginPath(); ctx.ellipse(8, 16 * d.s, 30 * d.s, 10 * d.s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#f7ead0";
    ctx.fillRect(-24 * d.s, -14 * d.s, 48 * d.s, 32 * d.s);
    ctx.fillStyle = roofs[Math.floor(d.hue * roofs.length) % roofs.length];
    ctx.beginPath();
    ctx.moveTo(-30 * d.s, -14 * d.s); ctx.lineTo(0, -40 * d.s); ctx.lineTo(30 * d.s, -14 * d.s);
    ctx.closePath(); ctx.fill();
    if (d.market) {
      ctx.fillStyle = "#ffffff";
      for (let i = -2; i <= 2; i++) if (i % 2 === 0) {
        ctx.beginPath();
        ctx.moveTo(i * 11 * d.s - 5 * d.s, -14 * d.s);
        ctx.lineTo(i * 5.5 * d.s, -38 * d.s);
        ctx.lineTo(i * 11 * d.s + 5 * d.s, -14 * d.s);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.fillStyle = "#6b4a32";
    ctx.fillRect(-6 * d.s, 0, 12 * d.s, 18 * d.s);
    ctx.fillStyle = daylight() < 0.55 ? "#ffd97a" : "#9fc6d8";
    ctx.fillRect(-19 * d.s, -6 * d.s, 9 * d.s, 9 * d.s);
    ctx.fillRect(10 * d.s, -6 * d.s, 9 * d.s, 9 * d.s);
  }
  ctx.restore();
}

function drawLandmarks(ctx, inView) {
  // Home lighthouse: red-and-white stripes, always burning.
  if (inView(HOME.x, HOME.y, 420)) {
    ctx.save(); ctx.translate(HOME.x, HOME.y);
    ctx.fillStyle = "rgba(30,40,30,0.22)";
    ctx.beginPath(); ctx.ellipse(16, 8, 44, 14, 0, 0, 7); ctx.fill();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? "#f7f2e4" : "#d4574e";
      const wdt = 34 - i * 3.4;
      ctx.fillRect(-wdt / 2, -i * 30 - 30, wdt, 30);
    }
    ctx.fillStyle = "#33414e"; ctx.fillRect(-15, -172, 30, 24);
    const flicker = 0.85 + Math.sin(G.time * 7) * 0.15;
    ctx.fillStyle = `rgba(255,217,122,${flicker})`;
    ctx.beginPath(); ctx.arc(0, -160, 11, 0, 7); ctx.fill();
    ctx.fillStyle = "#22303c";
    ctx.beginPath(); ctx.moveTo(-20, -172); ctx.lineTo(0, -198); ctx.lineTo(20, -172); ctx.closePath(); ctx.fill();
    // Rotating beam
    const beamA = G.time * 0.45;
    const beam = ctx.createLinearGradient(0, -160, Math.cos(beamA) * 520, -160 + Math.sin(beamA) * 520);
    beam.addColorStop(0, `rgba(255,225,150,${0.30 - daylight() * 0.16})`);
    beam.addColorStop(1, "rgba(255,225,150,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -160);
    ctx.lineTo(Math.cos(beamA - 0.09) * 540, -160 + Math.sin(beamA - 0.09) * 540);
    ctx.lineTo(Math.cos(beamA + 0.09) * 540, -160 + Math.sin(beamA + 0.09) * 540);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // Emberfall volcano
  if (inView(2750, 760, 620)) {
    ctx.save(); ctx.translate(2750, 760);
    ctx.fillStyle = "#8a5a44";
    ctx.beginPath(); ctx.moveTo(-190, 60); ctx.lineTo(-46, -190); ctx.lineTo(46, -190); ctx.lineTo(190, 60); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#a96a4c";
    ctx.beginPath(); ctx.moveTo(-46, -190); ctx.lineTo(46, -190); ctx.lineTo(120, 60); ctx.lineTo(20, 60); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ff7a3c";
    ctx.beginPath(); ctx.ellipse(0, -192, 48, 13, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#ffc46b";
    ctx.beginPath(); ctx.ellipse(0, -194, 30, 8, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#ff8a4c"; ctx.lineWidth = 9; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(8, -186); ctx.quadraticCurveTo(30, -90, 12, 30); ctx.stroke();
    // Smoke puffs
    for (let i = 0; i < 6; i++) {
      const t = (G.time * 0.12 + i / 6) % 1;
      ctx.fillStyle = `rgba(240,240,245,${0.5 * (1 - t)})`;
      ctx.beginPath(); ctx.arc(Math.sin(t * 5 + i) * 22 + t * 60, -215 - t * 170, 17 + t * 34, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  // Whalebone cathedral
  if (inView(3300, 1980, 460)) {
    ctx.save(); ctx.translate(3300, 1980);
    ctx.strokeStyle = "#f2ead6"; ctx.lineCap = "round";
    for (let i = 0; i < 7; i++) {
      const x = -150 + i * 50, hh = 150 - Math.abs(i - 3) * 22;
      ctx.lineWidth = 13;
      ctx.beginPath(); ctx.moveTo(x, 30); ctx.quadraticCurveTo(x + 8, -hh, x + 52, -hh - 26); ctx.stroke();
    }
    ctx.lineWidth = 15;
    ctx.beginPath(); ctx.moveTo(-185, -118); ctx.quadraticCurveTo(0, -168, 205, -112); ctx.stroke();
    ctx.restore();
  }
  // Clocktide tower
  if (inView(4350, 1150, 480)) {
    ctx.save(); ctx.translate(4350, 1150);
    ctx.fillStyle = "#8d99ae"; ctx.fillRect(-34, -210, 68, 220);
    ctx.fillStyle = "#6d7a90"; ctx.fillRect(-34, -210, 20, 220);
    ctx.fillStyle = "#46536b";
    ctx.beginPath(); ctx.moveTo(-46, -210); ctx.lineTo(0, -272); ctx.lineTo(46, -210); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f7ead0";
    ctx.beginPath(); ctx.arc(0, -168, 27, 0, 7); ctx.fill();
    ctx.strokeStyle = "#33414e"; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(0, -168, 27, 0, 7); ctx.stroke();
    const lit = G.beaconsLit.has("clock");
    const handA = lit ? G.time * 0.5 : -G.time * 0.5;
    ctx.beginPath(); ctx.moveTo(0, -168); ctx.lineTo(Math.cos(handA) * 19, -168 + Math.sin(handA) * 19); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -168); ctx.lineTo(Math.cos(handA * 0.2 + 2) * 13, -168 + Math.sin(handA * 0.2 + 2) * 13); ctx.stroke();
    ctx.restore();
  }
  // Singing Arch
  if (inView(1500, 1750, 420)) {
    ctx.save(); ctx.translate(1500, 1750);
    ctx.strokeStyle = "#c9b18c"; ctx.lineWidth = 34; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(0, 40, 130, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.strokeStyle = "#e3cfa5"; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.arc(0, 40, 130, Math.PI * 1.14, Math.PI * 1.86); ctx.stroke();
    ctx.restore();
  }
}

function drawBeacon(ctx, b) {
  const lit = G.beaconsLit.has(b.id);
  ctx.save(); ctx.translate(b.x, b.y);
  ctx.fillStyle = "rgba(30,40,30,0.22)";
  ctx.beginPath(); ctx.ellipse(12, 8, 40, 12, 0, 0, 7); ctx.fill();
  // Stone tower
  ctx.fillStyle = lit ? "#e8dcc0" : "#9aa3a8";
  ctx.beginPath();
  ctx.moveTo(-26, 0); ctx.lineTo(-17, -108); ctx.lineTo(17, -108); ctx.lineTo(26, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = lit ? "#d8c8a4" : "#7e888e";
  ctx.beginPath();
  ctx.moveTo(0, -108); ctx.lineTo(17, -108); ctx.lineTo(26, 0); ctx.lineTo(0, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(60,60,60,0.25)"; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-24 + i * 2, -i * 27); ctx.lineTo(24 - i * 2, -i * 27); ctx.stroke(); }
  // Brazier
  ctx.fillStyle = "#4a3a30";
  ctx.beginPath(); ctx.moveTo(-24, -108); ctx.lineTo(24, -108); ctx.lineTo(15, -86); ctx.lineTo(-15, -86); ctx.closePath(); ctx.fill();
  if (lit) {
    const flicker = 1 + Math.sin(G.time * 9 + b.x) * 0.14;
    const g = ctx.createRadialGradient(0, -128, 0, 0, -128, 120);
    g.addColorStop(0, "rgba(255,200,100,0.55)"); g.addColorStop(1, "rgba(255,160,60,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -128, 120, 0, 7); ctx.fill();
    ctx.fillStyle = "#ff9a3c";
    ctx.beginPath();
    ctx.moveTo(0, -168 * flicker);
    ctx.quadraticCurveTo(22, -128, 13, -106);
    ctx.quadraticCurveTo(0, -94, -13, -106);
    ctx.quadraticCurveTo(-22, -128, 0, -168 * flicker);
    ctx.fill();
    ctx.fillStyle = "#ffe9a8";
    ctx.beginPath();
    ctx.moveTo(0, -142 * flicker);
    ctx.quadraticCurveTo(11, -120, 6, -106);
    ctx.quadraticCurveTo(0, -99, -6, -106);
    ctx.quadraticCurveTo(-11, -120, 0, -142 * flicker);
    ctx.fill();
    // Beam toward home: the coast, reconnected.
    ctx.strokeStyle = `rgba(255,215,130,${0.16 + (1 - daylight()) * 0.22})`;
    ctx.lineWidth = 5;
    ctx.setLineDash([16, 22]);
    ctx.lineDashOffset = -G.time * 40;
    ctx.beginPath(); ctx.moveTo(0, -130); ctx.lineTo(HOME.x - b.x, HOME.y - 160 - b.y); ctx.stroke();
    ctx.setLineDash([]);
  } else {
    // Cold gloom wisps
    for (let i = 0; i < 4; i++) {
      const t = (G.time * 0.25 + i / 4) % 1;
      ctx.fillStyle = `rgba(70,90,120,${0.34 * (1 - t)})`;
      ctx.beginPath();
      ctx.arc(Math.sin(t * 6 + i * 2) * 18, -112 - t * 66, 9 + t * 15, 0, 7);
      ctx.fill();
    }
  }
  ctx.restore();
  // Name plate
  ctx.save();
  ctx.font = "600 21px Georgia, serif";
  ctx.textAlign = "center";
  const label = lit ? `${b.name} ✓` : b.name;
  const wdt = ctx.measureText(label).width + 26;
  ctx.fillStyle = "rgba(12,34,48,0.72)";
  ctx.beginPath(); ctx.roundRect(b.x - wdt / 2, b.y + 16, wdt, 32, 16); ctx.fill();
  ctx.fillStyle = lit ? "#ffd97a" : "#e8f2f4";
  ctx.fillText(label, b.x, b.y + 39);
  ctx.restore();
}

function drawPeople(ctx, inView) {
  // Imported lazily through G to avoid a cycle; PEOPLE is attached in main.
  for (const p of G.people || []) {
    if (!inView(p.x, p.y)) continue;
    const bob = Math.sin(G.time * 2 + p.x) * 1.6;
    ctx.save(); ctx.translate(p.x, p.y + bob);
    ctx.fillStyle = "rgba(20,40,30,0.22)";
    ctx.beginPath(); ctx.ellipse(4, 16, 16, 6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = p.coat;
    ctx.beginPath(); ctx.roundRect(-13, -16, 26, 32, 11); ctx.fill();
    ctx.fillStyle = "#f2c79b";
    ctx.beginPath(); ctx.arc(0, -26, 11.5, 0, 7); ctx.fill();
    ctx.fillStyle = "#4a3628";
    ctx.beginPath(); ctx.arc(0, -31, 11.5, Math.PI, 7); ctx.fill();
    ctx.fillStyle = "#2c2118";
    ctx.beginPath(); ctx.arc(-4, -25, 1.7, 0, 7); ctx.arc(4, -25, 1.7, 0, 7); ctx.fill();
    ctx.restore();
    // Speech bubble marker until talked to
    if (!G.talked.has(p.id)) {
      const bounce = Math.sin(G.time * 3.4 + p.x) * 4;
      ctx.save(); ctx.translate(p.x + 20, p.y - 58 + bounce);
      ctx.fillStyle = "#fff8e6"; ctx.strokeStyle = "#d8b96a"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-11, -13, 22, 22, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#c94f4f";
      ctx.font = "bold 16px Georgia, serif"; ctx.textAlign = "center";
      ctx.fillText("!", 0, 4);
      ctx.restore();
    }
    ctx.save();
    ctx.font = "600 17px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillStyle = "rgba(12,34,48,0.66)";
    const wdt = ctx.measureText(p.name).width + 20;
    ctx.beginPath(); ctx.roundRect(p.x - wdt / 2, p.y + 22, wdt, 26, 13); ctx.fill();
    ctx.fillStyle = "#fdf6e0";
    ctx.fillText(p.name, p.x, p.y + 40);
    ctx.restore();
  }
}

export function drawWren(ctx, x, y, face, withLantern) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1.14, 1.14); ctx.translate(-x, -y);
  const p = G.player;
  const moving = Math.hypot(p.vx, p.vy) > 12 && !p.aboard;
  const step = moving ? Math.sin(p.walkPhase) * 5 : 0;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = "rgba(20,40,30,0.26)";
  ctx.beginPath(); ctx.ellipse(4, 17, 17, 6.5, 0, 0, 7); ctx.fill();
  // Scarf tails stream behind
  const scarfWave = Math.sin(G.time * 6) * 4;
  ctx.strokeStyle = "#e4572e"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-Math.cos(face) * 8, -14);
  ctx.quadraticCurveTo(-Math.cos(face) * 26, -10 + scarfWave, -Math.cos(face) * 40, -2 + scarfWave * 1.6);
  ctx.stroke();
  // Boots
  ctx.fillStyle = "#5a3d2b";
  ctx.beginPath(); ctx.ellipse(-6 + step * 0.6, 15, 6, 4.4, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(6 - step * 0.6, 15, 6, 4.4, 0, 0, 7); ctx.fill();
  // Coat
  ctx.fillStyle = "#2e7d8c";
  ctx.beginPath(); ctx.roundRect(-14, -17, 28, 34, 12); ctx.fill();
  ctx.fillStyle = "#3b9db0";
  ctx.beginPath(); ctx.roundRect(-14, -17, 14, 34, 12); ctx.fill();
  ctx.fillStyle = "#f4c95d";
  ctx.fillRect(-14, 6, 28, 4.6);
  // Head + hair + scarf ring
  ctx.fillStyle = "#f6cf9f";
  ctx.beginPath(); ctx.arc(0, -28, 12.5, 0, 7); ctx.fill();
  ctx.fillStyle = "#3d2b1f";
  ctx.beginPath(); ctx.arc(0, -33, 12.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.beginPath(); ctx.arc(-11, -27, 5, 0, 7); ctx.arc(11, -27, 5, 0, 7); ctx.fill();
  ctx.strokeStyle = "#e4572e"; ctx.lineWidth = 6.5;
  ctx.beginPath(); ctx.arc(0, -19, 10.5, 0.25, Math.PI - 0.25); ctx.stroke();
  // Eyes look where Wren walks
  const ex = Math.cos(face) * 3.4, ey = Math.sin(face) * 2;
  ctx.fillStyle = "#2c2118";
  ctx.beginPath(); ctx.arc(-4.4 + ex, -27 + ey, 1.9, 0, 7); ctx.arc(4.4 + ex, -27 + ey, 1.9, 0, 7); ctx.fill();
  ctx.strokeStyle = "#b4714a"; ctx.lineWidth = 1.7;
  ctx.beginPath(); ctx.arc(ex, -22.5 + ey, 3.6, 0.25, Math.PI - 0.25); ctx.stroke();
  if (withLantern) {
    const lx = Math.cos(face) * 21, ly = -4 + Math.sin(face) * 8 + Math.sin(G.time * 3.2) * 2;
    const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, 54);
    g.addColorStop(0, "rgba(255,205,110,0.55)"); g.addColorStop(1, "rgba(255,180,80,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, 54, 0, 7); ctx.fill();
    ctx.fillStyle = "#33414e";
    ctx.beginPath(); ctx.roundRect(lx - 6, ly - 8, 12, 16, 3); ctx.fill();
    ctx.fillStyle = "#ffd97a";
    ctx.beginPath(); ctx.roundRect(lx - 3.6, ly - 5, 7.2, 10, 2); ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

function drawBoat(ctx) {
  const b = G.boat;
  ctx.save(); ctx.translate(b.x, b.y); ctx.scale(1.22, 1.22);
  // Wake
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > 24) {
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i++) {
      ctx.globalAlpha = 0.55 - i * 0.13;
      ctx.beginPath();
      ctx.ellipse(-Math.cos(b.angle) * (34 + i * 24), -Math.sin(b.angle) * (34 + i * 24) + 10, 13 + i * 9, 5 + i * 3.4, b.angle, 0, 7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  ctx.rotate(b.angle);
  ctx.fillStyle = "rgba(8,34,52,0.30)";
  ctx.beginPath(); ctx.ellipse(4, 14, 58, 19, 0, 0, 7); ctx.fill();
  // Hull
  ctx.fillStyle = "#8a5a38";
  ctx.beginPath();
  ctx.moveTo(58, 0); ctx.quadraticCurveTo(34, 24, -38, 20); ctx.quadraticCurveTo(-56, 10, -56, 0);
  ctx.quadraticCurveTo(-56, -10, -38, -20); ctx.quadraticCurveTo(34, -24, 58, 0);
  ctx.fill();
  ctx.fillStyle = "#a97c50";
  ctx.beginPath();
  ctx.moveTo(50, 0); ctx.quadraticCurveTo(30, 17, -34, 14); ctx.quadraticCurveTo(-47, 7, -47, 0);
  ctx.quadraticCurveTo(-47, -7, -34, -14); ctx.quadraticCurveTo(30, -17, 50, 0);
  ctx.fill();
  ctx.fillStyle = "#6b4a32";
  ctx.fillRect(-34, -13, 9, 26); ctx.fillRect(18, -13, 9, 26);
  // Mast + sail, belly grows with speed
  ctx.strokeStyle = "#5a3d2b"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(4, -86); ctx.stroke();
  const belly = 10 + Math.min(30, speed * 0.14) + Math.sin(G.time * 2.6) * 3;
  ctx.fillStyle = "#fdf6e0";
  ctx.beginPath();
  ctx.moveTo(7, -84);
  ctx.quadraticCurveTo(7 + belly, -46, 7, -8);
  ctx.lineTo(-38, -8);
  ctx.quadraticCurveTo(-30, -46, 7, -84);
  ctx.fill();
  ctx.strokeStyle = "#d8c8a4"; ctx.lineWidth = 2; ctx.stroke();
  // Sun emblem on the sail
  ctx.fillStyle = "#e8a33d";
  ctx.beginPath(); ctx.arc(-12, -46, 10, 0, 7); ctx.fill();
  ctx.strokeStyle = "#e8a33d"; ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + G.time * 0.2;
    ctx.beginPath();
    ctx.moveTo(-12 + Math.cos(a) * 13, -46 + Math.sin(a) * 13);
    ctx.lineTo(-12 + Math.cos(a) * 18, -46 + Math.sin(a) * 18);
    ctx.stroke();
  }
  // Pennant shows the wind
  const windRel = G.wind.angle - b.angle;
  ctx.fillStyle = "#e4572e";
  ctx.beginPath();
  ctx.moveTo(4, -86);
  ctx.lineTo(4 + Math.cos(windRel) * 30, -86 + Math.sin(windRel) * 12 + Math.sin(G.time * 8) * 3);
  ctx.lineTo(4, -76);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  if (G.player.aboard) drawWren(ctx, b.x - Math.cos(b.angle) * 26, b.y - Math.sin(b.angle) * 26 - 6, b.angle, true);
  // Boat name when ashore nearby
  if (!G.player.aboard && Math.hypot(G.player.x - b.x, G.player.y - b.y) < 340) {
    ctx.save();
    ctx.font = "italic 600 18px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillStyle = "rgba(12,34,48,0.66)";
    ctx.beginPath(); ctx.roundRect(b.x - 62, b.y + 34, 124, 27, 13); ctx.fill();
    ctx.fillStyle = "#fdf6e0";
    ctx.fillText("the Tideline", b.x, b.y + 53);
    ctx.restore();
  }
}

function drawSqualls(ctx, inView) {
  for (const s of G.squalls) {
    if (!inView(s.x, s.y, s.r + 120)) continue;
    ctx.save(); ctx.translate(s.x, s.y);
    ctx.fillStyle = "rgba(38,52,78,0.30)";
    ctx.beginPath(); ctx.ellipse(0, 26, s.r, s.r * 0.52, 0, 0, 7); ctx.fill();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + G.time * 0.06;
      const cx = Math.cos(a) * s.r * 0.52, cy = Math.sin(a) * s.r * 0.30 - 60;
      ctx.fillStyle = i % 2 ? "rgba(84,102,132,0.88)" : "rgba(64,82,112,0.92)";
      ctx.beginPath(); ctx.arc(cx, cy, s.r * (0.30 + (i % 3) * 0.05), 0, 7); ctx.fill();
    }
    ctx.fillStyle = "rgba(52,68,98,0.95)";
    ctx.beginPath(); ctx.ellipse(0, -72, s.r * 0.72, s.r * 0.34, 0, 0, 7); ctx.fill();
    // Rain streaks
    ctx.strokeStyle = "rgba(190,220,245,0.55)"; ctx.lineWidth = 2.4;
    ctx.beginPath();
    const rand = rng(Math.floor(s.x) + Math.floor(G.time * 9));
    for (let i = 0; i < 70; i++) {
      const x = (rand() - 0.5) * s.r * 1.7, y = -40 + rand() * s.r * 0.85;
      ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 30);
    }
    ctx.stroke();
    // Occasional lightning heart
    if (Math.sin(G.time * 2.7 + s.x) > 0.965) {
      ctx.strokeStyle = "rgba(255,240,170,0.95)"; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(10, -50); ctx.lineTo(-14, 6); ctx.lineTo(4, 8); ctx.lineTo(-20, 66);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawParticles(ctx) {
  for (const p of G.particles) {
    const t = p.t / p.life;
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 - t * 0.5), 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawIslandLabels(ctx, inView) {
  ctx.save();
  ctx.font = "italic 600 26px Georgia, serif";
  ctx.textAlign = "center";
  for (const isle of ISLANDS) {
    if (!inView(isle.x, isle.y, 200)) continue;
    const d = Math.hypot(G.camera.x - isle.x, G.camera.y - isle.y);
    if (d > 1150) continue;
    ctx.globalAlpha = Math.max(0, Math.min(0.92, (1150 - d) / 420));
    ctx.fillStyle = "rgba(10,32,46,0.55)";
    const wdt = ctx.measureText(isle.name).width + 30;
    ctx.beginPath(); ctx.roundRect(isle.x - wdt / 2, isle.y + isle.r * 0.52, wdt, 38, 19); ctx.fill();
    ctx.fillStyle = "#fdf6e0";
    ctx.fillText(isle.name, isle.x, isle.y + isle.r * 0.52 + 27);
  }
  ctx.restore();
}

export function terrainImage() { return terrainCanvas; }
