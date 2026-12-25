// Everything the player reads: quest card, chart, compass, dialogue, menus.
// Panels are parchment and ink, so screenshots read as a storybook voyage.
import { G, allLit } from "./state.js";
import { WORLD, ISLANDS, BEACONS, HOME, DISCOVERIES } from "./world.js";
import { terrainImage, daylight } from "./render.js";

const INK = "#17384a";
const PARCH = "rgba(253,246,224,0.94)";
const GOLD = "#e8a33d";

function panel(ctx, x, y, w, h, r = 16) {
  ctx.save();
  ctx.shadowColor = "rgba(6,26,40,0.35)";
  ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  ctx.fillStyle = PARCH;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = "rgba(176,141,87,0.85)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x + 3, y + 3, w - 6, h - 6, r - 3); ctx.stroke();
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(" ");
  let line = "", yy = y;
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, yy); line = word; yy += lineH; }
    else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

export function drawHud(ctx, view, prompt) {
  const { w, h } = view;
  if (G.mode === "title") return;
  drawQuestCard(ctx);
  drawCompass(ctx, w);
  drawMinimap(ctx, w);
  drawInventory(ctx, h);
  if (prompt) drawPrompt(ctx, w, h, prompt);
  if (G.toast) drawToast(ctx, w);
  if (G.mode === "dialogue" && G.dialogue) drawDialogue(ctx, w, h);
  if (G.mode === "help") drawHelp(ctx, w, h);
  if (G.mode === "map") drawFullMap(ctx, w, h);
  if (G.mode === "pause") drawPause(ctx, w, h);
  if (G.mode === "win") drawWin(ctx, w, h);
}

function drawQuestCard(ctx) {
  const obj = G.objective;
  if (!obj) return;
  const dist = Math.round(Math.hypot(obj.x - G.player.x, obj.y - G.player.y) / 10);
  panel(ctx, 18, 18, 392, 104);
  ctx.fillStyle = GOLD;
  ctx.font = "700 13px Georgia, serif"; ctx.textAlign = "left";
  ctx.fillText(obj.chapter.toUpperCase(), 38, 46);
  ctx.fillStyle = INK;
  ctx.font = "700 21px Georgia, serif";
  wrapText(ctx, obj.label, 38, 76, 330, 24);
  ctx.font = "600 15px Georgia, serif";
  ctx.fillStyle = "#7a6a4a";
  ctx.fillText(`◆ ${dist} m — follow the gold route`, 38, 108);
  // Beacon pips
  BEACONS.forEach((b, i) => {
    const x = 348 + i * 0; // pips sit under the distance line instead
    void x;
    const px = 300 + i * 22, py = 104;
    ctx.beginPath(); ctx.arc(px, py, 7.5, 0, 7);
    ctx.fillStyle = G.beaconsLit.has(b.id) ? "#ffb347" : "rgba(120,130,140,0.4)";
    ctx.fill();
    ctx.strokeStyle = "#b08d57"; ctx.lineWidth = 1.6; ctx.stroke();
  });
}

function drawCompass(ctx, w) {
  const cx = w / 2, y = 34;
  panel(ctx, cx - 190, 14, 380, 42, 21);
  const heading = G.player.aboard ? G.boat.angle : G.player.face;
  const dirs = [["N", -Math.PI / 2], ["NE", -Math.PI / 4], ["E", 0], ["SE", Math.PI / 4], ["S", Math.PI / 2], ["SW", Math.PI * 0.75], ["W", Math.PI], ["NW", -Math.PI * 0.75]];
  ctx.textAlign = "center";
  for (const [label, a] of dirs) {
    let diff = a - heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > 1.15) continue;
    const x = cx + diff * 150;
    ctx.font = label.length === 1 ? "700 17px Georgia, serif" : "600 13px Georgia, serif";
    ctx.fillStyle = label === "N" ? "#c94f4f" : INK;
    ctx.globalAlpha = 1 - Math.abs(diff) / 1.5;
    ctx.fillText(label, x, y + 5);
  }
  ctx.globalAlpha = 1;
  // Objective bearing diamond
  if (G.objective) {
    const bearing = Math.atan2(G.objective.y - G.player.y, G.objective.x - G.player.x);
    let diff = bearing - heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const x = cx + Math.max(-172, Math.min(172, diff * 150));
    ctx.fillStyle = GOLD;
    ctx.save(); ctx.translate(x, y + 15); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-5, -5, 10, 10); ctx.restore();
  }
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.moveTo(cx, 18); ctx.lineTo(cx - 6, 28); ctx.lineTo(cx + 6, 28); ctx.closePath(); ctx.fill();
}

function drawMinimap(ctx, w) {
  const size = 208, x = w - size - 18, y = 18;
  panel(ctx, x - 8, y - 8, size + 16, size * (WORLD.h / WORLD.w) + 44, 16);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, size, size * (WORLD.h / WORLD.w), 10); ctx.clip();
  ctx.fillStyle = "#2e7d9c"; ctx.fillRect(x, y, size, size * (WORLD.h / WORLD.w));
  const img = terrainImage();
  if (img) ctx.drawImage(img, x, y, size, size * (WORLD.h / WORLD.w));
  const sx = (wx) => x + (wx / WORLD.w) * size;
  const sy = (wy) => y + (wy / WORLD.h) * size * (WORLD.h / WORLD.w);
  // Route
  if (G.objective) {
    ctx.strokeStyle = "#ffcd5c"; ctx.lineWidth = 2.6; ctx.setLineDash([6, 5]);
    ctx.lineDashOffset = -G.time * 22;
    ctx.beginPath();
    ctx.moveTo(sx(G.player.x), sy(G.player.y));
    const mx = (sx(G.player.x) + sx(G.objective.x)) / 2, my = (sy(G.player.y) + sy(G.objective.y)) / 2 - 18;
    ctx.quadraticCurveTo(mx, my, sx(G.objective.x), sy(G.objective.y));
    ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#ffcd5c";
    ctx.beginPath(); ctx.arc(sx(G.objective.x), sy(G.objective.y), 5.5, 0, 7); ctx.fill();
    ctx.strokeStyle = "#fff3c4"; ctx.lineWidth = 1.8; ctx.stroke();
  }
  for (const b of BEACONS) {
    ctx.fillStyle = G.beaconsLit.has(b.id) ? "#ffb347" : "#5a6b7a";
    ctx.beginPath(); ctx.arc(sx(b.x), sy(b.y), 4.4, 0, 7); ctx.fill();
    ctx.strokeStyle = "#fdf6e0"; ctx.lineWidth = 1.4; ctx.stroke();
  }
  ctx.fillStyle = "#d4574e";
  ctx.beginPath(); ctx.arc(sx(HOME.x), sy(HOME.y), 4.4, 0, 7); ctx.fill();
  // Player arrow
  ctx.save();
  ctx.translate(sx(G.player.x), sy(G.player.y));
  ctx.rotate(G.player.aboard ? G.boat.angle : G.player.face);
  ctx.fillStyle = "#ffffff"; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-6, -5.4); ctx.lineTo(-3, 0); ctx.lineTo(-6, 5.4); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.fillStyle = INK;
  ctx.font = "700 13px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText("SUNKEN ATLAS · M chart", x + size / 2, y + size * (WORLD.h / WORLD.w) + 26);
}

function drawInventory(ctx, h) {
  const y = h - 64;
  panel(ctx, 18, y, 430, 48, 24);
  ctx.textAlign = "left";
  // Hearts
  for (let i = 0; i < 5; i++) {
    const x = 44 + i * 27;
    ctx.fillStyle = i < G.player.hearts ? "#e4572e" : "rgba(140,140,140,0.35)";
    ctx.save(); ctx.translate(x, y + 24); ctx.scale(1, 1);
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-13, -3, -7, -13, 0, -6);
    ctx.bezierCurveTo(7, -13, 13, -3, 0, 8);
    ctx.fill(); ctx.restore();
  }
  ctx.font = "700 17px Georgia, serif"; ctx.fillStyle = INK;
  ctx.fillText(`🔥 ${G.embers}`, 196, y + 31);
  ctx.fillText(`✦ ${G.charts}/10 charts`, 262, y + 31);
  ctx.fillText(`wood ${G.wood}`, 378, y + 31);
  // Stamina / hull bar
  const frac = G.player.aboard ? G.boat.hull / 5 : G.player.stamina;
  ctx.fillStyle = "rgba(23,56,74,0.16)";
  ctx.beginPath(); ctx.roundRect(196, y + 36, 150, 6, 3); ctx.fill();
  ctx.fillStyle = G.player.aboard ? "#8a5a38" : "#57a05e";
  ctx.beginPath(); ctx.roundRect(196, y + 36, 150 * Math.max(0, Math.min(1, frac)), 6, 3); ctx.fill();
  ctx.font = "600 11px Georgia, serif"; ctx.fillStyle = "#7a6a4a";
  ctx.fillText(G.player.aboard ? "HULL" : "STAMINA", 196, y + 15);
}

function drawPrompt(ctx, w, h, prompt) {
  ctx.font = "700 19px Georgia, serif";
  const wdt = ctx.measureText(prompt).width + 52;
  panel(ctx, w / 2 - wdt / 2, h - 118, wdt, 46, 23);
  ctx.fillStyle = INK; ctx.textAlign = "center";
  ctx.fillText(prompt, w / 2, h - 88);
}

function drawToast(ctx, w) {
  const t = G.toast.t;
  const alpha = t < 0.3 ? t / 0.3 : t > 4.2 ? Math.max(0, 1 - (t - 4.2) / 0.8) : 1;
  ctx.save(); ctx.globalAlpha = alpha;
  const y = 138 - (1 - alpha) * 14;
  panel(ctx, w / 2 - 300, y, 600, 84);
  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  ctx.font = "700 23px Georgia, serif";
  ctx.fillText(G.toast.title, w / 2, y + 36);
  ctx.font = "italic 600 16.5px Georgia, serif";
  ctx.fillStyle = "#6a5a3e";
  wrapText(ctx, G.toast.body, w / 2, y + 62, 540, 20);
  ctx.restore();
}

function drawDialogue(ctx, w, h) {
  const { person, line } = G.dialogue;
  panel(ctx, w / 2 - 430, h - 238, 860, 168, 20);
  // Portrait medallion
  ctx.save();
  ctx.beginPath(); ctx.arc(w / 2 - 356, h - 154, 46, 0, 7); ctx.clip();
  ctx.fillStyle = "#bfe0ea"; ctx.fillRect(w / 2 - 402, h - 200, 92, 92);
  ctx.fillStyle = person.coat;
  ctx.beginPath(); ctx.roundRect(w / 2 - 382, h - 138, 52, 44, 16); ctx.fill();
  ctx.fillStyle = "#f2c79b";
  ctx.beginPath(); ctx.arc(w / 2 - 356, h - 158, 24, 0, 7); ctx.fill();
  ctx.fillStyle = "#4a3628";
  ctx.beginPath(); ctx.arc(w / 2 - 356, h - 168, 24, Math.PI, 7); ctx.fill();
  ctx.fillStyle = "#2c2118";
  ctx.beginPath(); ctx.arc(w / 2 - 364, h - 156, 3, 0, 7); ctx.arc(w / 2 - 348, h - 156, 3, 0, 7); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "#b08d57"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(w / 2 - 356, h - 154, 46, 0, 7); ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = INK;
  ctx.font = "700 24px Georgia, serif";
  ctx.fillText(person.name, w / 2 - 292, h - 196);
  const nameW = ctx.measureText(person.name).width;
  ctx.font = "italic 600 15px Georgia, serif";
  ctx.fillStyle = "#8a7450";
  ctx.fillText(person.role, w / 2 - 292 + nameW + 16, h - 196);
  ctx.font = "600 21px Georgia, serif";
  ctx.fillStyle = "#2c4454";
  wrapText(ctx, `“${person.lines[line]}”`, w / 2 - 292, h - 158, 660, 29);
  ctx.font = "700 15px Georgia, serif";
  ctx.fillStyle = GOLD;
  ctx.textAlign = "right";
  const last = line >= person.lines.length - 1;
  ctx.fillText(last ? "E / click — set sail ▸" : `E / click — continue  (${line + 1}/${person.lines.length}) ▸`, w / 2 + 396, h - 92);
}

const HELP_LINES = [
  ["W A S D / ←↑↓→", "Walk, or steer the Tideline"],
  ["Shift", "Sprint on foot · trim the sail for speed"],
  ["E", "Talk · board / leave the boat · light a beacon"],
  ["M", "Open the chart of the Sunken Atlas"],
  ["H", "This help — open it any time"],
  ["R", "Patch the hull with driftwood (aboard)"],
  ["Click", "Set a gold route marker · advance dialogue"],
  ["P / Esc", "Pause · close panels"],
  ["N", "Mute the sea"],
];

function drawHelp(ctx, w, h) {
  ctx.fillStyle = "rgba(8,30,46,0.55)";
  ctx.fillRect(0, 0, w, h);
  const pw = 680, ph = 560, x = w / 2 - pw / 2, y = h / 2 - ph / 2;
  panel(ctx, x, y, pw, ph, 22);
  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  ctx.font = "700 34px Georgia, serif";
  ctx.fillText("How to sail the Tideline", w / 2, y + 58);
  ctx.font = "italic 600 17px Georgia, serif";
  ctx.fillStyle = "#7a6a4a";
  ctx.fillText("Relight five beacons. Find ten star charts. Come home.", w / 2, y + 88);
  ctx.textAlign = "left";
  HELP_LINES.forEach(([key, what], i) => {
    const yy = y + 138 + i * 42;
    ctx.fillStyle = "#17384a";
    ctx.beginPath(); ctx.roundRect(x + 56, yy - 24, 196, 34, 9); ctx.fill();
    ctx.fillStyle = "#fdf6e0";
    ctx.font = "700 16px Georgia, serif"; ctx.textAlign = "center";
    ctx.fillText(key, x + 154, yy - 1);
    ctx.textAlign = "left";
    ctx.fillStyle = INK;
    ctx.font = "600 18px Georgia, serif";
    ctx.fillText(what, x + 278, yy - 1);
  });
  // Close button — big, obvious, clickable.
  ctx.fillStyle = "#c94f4f";
  ctx.beginPath(); ctx.arc(x + pw - 38, y + 38, 21, 0, 7); ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x + pw - 47, y + 29); ctx.lineTo(x + pw - 29, y + 47);
  ctx.moveTo(x + pw - 29, y + 29); ctx.lineTo(x + pw - 47, y + 47);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#7a6a4a";
  ctx.font = "700 16px Georgia, serif";
  ctx.fillText("Press H or Esc, or click ✕, to return to the voyage", w / 2, y + ph - 28);
}

export function helpCloseHit(w, h, mx, my) {
  const pw = 680, ph = 560, x = w / 2 - pw / 2, y = h / 2 - ph / 2;
  return Math.hypot(mx - (x + pw - 38), my - (y + 38)) < 30;
}

function drawFullMap(ctx, w, h) {
  ctx.fillStyle = "rgba(8,30,46,0.60)";
  ctx.fillRect(0, 0, w, h);
  const mw = Math.min(w - 140, (h - 190) * (WORLD.w / WORLD.h));
  const mh = mw * (WORLD.h / WORLD.w);
  const x = w / 2 - mw / 2, y = h / 2 - mh / 2 + 16;
  panel(ctx, x - 26, y - 78, mw + 52, mh + 128, 22);
  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  ctx.font = "700 32px Georgia, serif";
  ctx.fillText("✦  The Sunken Atlas  ✦", w / 2, y - 34);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, mw, mh, 12); ctx.clip();
  ctx.fillStyle = "#2e7d9c"; ctx.fillRect(x, y, mw, mh);
  const img = terrainImage();
  if (img) ctx.drawImage(img, x, y, mw, mh);
  const sx = (wx) => x + (wx / WORLD.w) * mw;
  const sy = (wy) => y + (wy / WORLD.h) * mh;
  // Squalls on the chart
  for (const s of G.squalls) {
    ctx.fillStyle = "rgba(52,68,98,0.55)";
    ctx.beginPath(); ctx.ellipse(sx(s.x), sy(s.y), (s.r / WORLD.w) * mw, (s.r / WORLD.h) * mh * 0.7, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#e8f2f4";
    ctx.font = "700 15px Georgia, serif";
    ctx.fillText("squall", sx(s.x), sy(s.y) + 5);
  }
  // Route
  if (G.objective) {
    ctx.strokeStyle = "#ffcd5c"; ctx.lineWidth = 4; ctx.setLineDash([12, 9]);
    ctx.lineDashOffset = -G.time * 34;
    ctx.beginPath();
    ctx.moveTo(sx(G.player.x), sy(G.player.y));
    ctx.quadraticCurveTo((sx(G.player.x) + sx(G.objective.x)) / 2, (sy(G.player.y) + sy(G.objective.y)) / 2 - 44, sx(G.objective.x), sy(G.objective.y));
    ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#ffcd5c";
    ctx.beginPath(); ctx.arc(sx(G.objective.x), sy(G.objective.y), 10, 0, 7); ctx.fill();
    ctx.strokeStyle = "#fff3c4"; ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.font = "italic 700 17px Georgia, serif";
  for (const isle of ISLANDS) {
    ctx.fillStyle = "rgba(253,246,224,0.92)";
    const label = isle.name;
    const tw = ctx.measureText(label).width + 16;
    ctx.beginPath(); ctx.roundRect(sx(isle.x) - tw / 2, sy(isle.y) - 13, tw, 26, 13); ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillText(label, sx(isle.x), sy(isle.y) + 6);
  }
  for (const b of BEACONS) {
    const lit = G.beaconsLit.has(b.id);
    ctx.fillStyle = lit ? "#ffb347" : "#5a6b7a";
    ctx.beginPath(); ctx.arc(sx(b.x), sy(b.y), 9, 0, 7); ctx.fill();
    ctx.strokeStyle = "#fdf6e0"; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = "#fdf6e0";
    ctx.font = "700 14px Georgia, serif";
    if (lit) ctx.fillText("🔥", sx(b.x), sy(b.y) - 14);
  }
  for (const d of DISCOVERIES) {
    if (!G.discovered.has(d.name)) continue;
    ctx.fillStyle = "#c39bff";
    ctx.font = "700 16px Georgia, serif";
    ctx.fillText("✦", sx(d.x), sy(d.y));
  }
  // Boat + player
  ctx.fillStyle = "#8a5a38";
  ctx.beginPath(); ctx.arc(sx(G.boat.x), sy(G.boat.y), 6, 0, 7); ctx.fill();
  ctx.save();
  ctx.translate(sx(G.player.x), sy(G.player.y));
  ctx.rotate(G.player.aboard ? G.boat.angle : G.player.face);
  ctx.fillStyle = "#ffffff"; ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-10, -9); ctx.lineTo(-5, 0); ctx.lineTo(-10, 9); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.fillStyle = "#7a6a4a";
  ctx.font = "700 16px Georgia, serif";
  ctx.fillText(`Beacons ${G.beaconsLit.size}/5 · Charts ${G.charts}/10 · Discoveries ${G.discovered.size}/8 · Press M or Esc to close`, w / 2, y + mh + 36);
}

function drawPause(ctx, w, h) {
  ctx.fillStyle = "rgba(8,30,46,0.55)";
  ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 260, h / 2 - 150, 520, 300, 22);
  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  ctx.font = "700 38px Georgia, serif";
  ctx.fillText("⚓ Paused", w / 2, h / 2 - 76);
  ctx.font = "600 19px Georgia, serif";
  ctx.fillStyle = "#4a5a68";
  ctx.fillText("The tide waits for you, Wren.", w / 2, h / 2 - 38);
  ctx.font = "700 18px Georgia, serif"; ctx.fillStyle = INK;
  ctx.fillText("P / Esc — resume", w / 2, h / 2 + 22);
  ctx.fillText("H — help        M — chart", w / 2, h / 2 + 58);
  ctx.fillText("Enter — restart the voyage", w / 2, h / 2 + 94);
}

function drawWin(ctx, w, h) {
  ctx.fillStyle = "rgba(10,32,52,0.45)";
  ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 380, h / 2 - 250, 760, 500, 24);
  ctx.textAlign = "center";
  ctx.fillStyle = GOLD;
  ctx.font = "700 17px Georgia, serif";
  ctx.fillText("✦  THE COAST IS LIT AGAIN  ✦", w / 2, h / 2 - 196);
  ctx.fillStyle = INK;
  ctx.font = "700 52px Georgia, serif";
  ctx.fillText("Welcome home, Wren", w / 2, h / 2 - 138);
  ctx.font = "italic 600 20px Georgia, serif";
  ctx.fillStyle = "#6a5a3e";
  wrapText(ctx, "Five beacons burn from Gullmarket to Frostmere, and the Sunken Atlas rises page by page into the light.", w / 2, h / 2 - 96, 620, 28);
  const mins = Math.floor(G.finishedIn / 60), secs = Math.floor(G.finishedIn % 60);
  const rows = [
    ["Voyage time", `${mins}:${String(secs).padStart(2, "0")}`],
    ["Beacons relit", `${G.beaconsLit.size} / 5`],
    ["Star charts recovered", `${G.charts} / 10`],
    ["Places discovered", `${G.discovered.size} / 8`],
    ["Hearts remaining", `${G.player.hearts} / 5`],
  ];
  rows.forEach(([k, v], i) => {
    const y = h / 2 - 26 + i * 44;
    ctx.textAlign = "left";
    ctx.font = "600 20px Georgia, serif"; ctx.fillStyle = "#4a5a68";
    ctx.fillText(k, w / 2 - 250, y);
    ctx.textAlign = "right";
    ctx.font = "700 22px Georgia, serif"; ctx.fillStyle = INK;
    ctx.fillText(v, w / 2 + 250, y);
    ctx.strokeStyle = "rgba(176,141,87,0.4)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(w / 2 - 250, y + 13); ctx.lineTo(w / 2 + 250, y + 13); ctx.stroke();
  });
  ctx.textAlign = "center";
  const rank = G.charts >= 10 && G.discovered.size >= 8 ? "Rank: Keeper of the Whole Coast ★★★"
    : G.charts >= 6 ? "Rank: Chartmaker of the Tideline ★★"
    : "Rank: Beacon Runner ★";
  ctx.font = "700 22px Georgia, serif"; ctx.fillStyle = "#c47b2a";
  ctx.fillText(rank, w / 2, h / 2 + 212);
  ctx.font = "700 17px Georgia, serif"; ctx.fillStyle = "#7a6a4a";
  ctx.fillText("Press Enter to sail again · keep exploring with Esc", w / 2, h / 2 + 244 - 12);
}

export function drawTitle(ctx, w, h) {
  // Dawn gradient veil over the living world behind.
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "rgba(16,52,84,0.30)");
  grad.addColorStop(0.55, "rgba(16,52,84,0.06)");
  grad.addColorStop(1, "rgba(10,36,60,0.55)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.textAlign = "center";
  ctx.save();
  ctx.shadowColor = "rgba(6,26,40,0.55)"; ctx.shadowBlur = 22; ctx.shadowOffsetY = 5;
  ctx.fillStyle = "#ffd97a";
  ctx.font = "700 21px Georgia, serif";
  ctx.fillText("✦  AN OPEN-WORLD VOYAGE  ✦", w / 2, h * 0.16);
  ctx.fillStyle = "#fdf6e0";
  ctx.font = "700 118px Georgia, serif";
  ctx.fillText("TIDELINE", w / 2, h * 0.16 + 112);
  ctx.font = "italic 600 31px Georgia, serif";
  ctx.fillStyle = "#ffe9b8";
  ctx.fillText("— The Sunken Atlas —", w / 2, h * 0.16 + 162);
  ctx.restore();

  panel(ctx, w / 2 - 430, h - 252, 860, 196, 22);
  ctx.fillStyle = INK;
  ctx.font = "600 20.5px Georgia, serif";
  wrapText(ctx, "Five beacons went cold in one night. Walk the islands, sail the Tideline between landmarks, follow the gold route — and bring the coast its light back.", w / 2, h - 206, 760, 29);
  ctx.font = "700 17px Georgia, serif";
  ctx.fillStyle = "#7a6a4a";
  ctx.fillText("WASD move · E talk / board / light · Shift sprint & sail · M chart · H help", w / 2, h - 128);
  const pulse = 0.75 + Math.sin(G.time * 3.2) * 0.25;
  ctx.fillStyle = `rgba(196,79,79,${pulse})`;
  ctx.beginPath(); ctx.roundRect(w / 2 - 190, h - 108, 380, 52, 26); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 22px Georgia, serif";
  ctx.fillText("⛵  Press Enter — set sail", w / 2, h - 74);
  void daylight;
  void allLit;
}
