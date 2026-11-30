// Drawing for Lullock: a moonlit mandala of rings on one canvas.
// The palette deepens as the session dims, but the glyphs stay readable
// at every step. Glyphs are drawn as simple shapes, so nothing depends
// on a font having the right symbol.

import { TOP_ANGLE } from "./puzzle.js";
import { breathState } from "./session.js";

export const RING_RADII = [108, 166, 224, 282];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function mixColor(bright, dim, t) {
  const r = Math.round(lerp(bright[0], dim[0], t));
  const g = Math.round(lerp(bright[1], dim[1], t));
  const b = Math.round(lerp(bright[2], dim[2], t));
  return `rgb(${r}, ${g}, ${b})`;
}

export function drawScene(ctx, size, rings, selectedIndex, session, dim) {
  const centre = size / 2;
  ctx.clearRect(0, 0, size, size);
  drawBackdrop(ctx, size, dim);

  if (session.phase === "breathing" || session.phase === "rest") {
    drawBreathing(ctx, centre, session, dim);
    return;
  }

  const puzzleAlpha = session.phase === "fading" ? 1 - session.fadeProgress : 1;
  ctx.save();
  ctx.globalAlpha = puzzleAlpha;
  drawGuideMarks(ctx, centre, dim);
  for (const ring of rings) {
    drawRing(ctx, centre, ring, ring.index === selectedIndex, dim);
  }
  drawCentreMoon(ctx, centre, dim);
  ctx.restore();

  if (session.phase === "fading") {
    ctx.save();
    ctx.globalAlpha = session.fadeProgress;
    drawBreathing(ctx, centre, session, dim);
    ctx.restore();
  }
}

function drawBackdrop(ctx, size, dim) {
  const gradient = ctx.createRadialGradient(size / 2, size * 0.42, 40, size / 2, size / 2, size * 0.62);
  gradient.addColorStop(0, mixColor([43, 60, 118], [18, 26, 58], dim));
  gradient.addColorStop(0.6, mixColor([27, 40, 88], [11, 17, 40], dim));
  gradient.addColorStop(1, mixColor([16, 24, 56], [6, 9, 24], dim));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  // A few still stars, softer as the room darkens.
  ctx.save();
  ctx.fillStyle = `rgba(210, 224, 255, ${lerp(0.5, 0.22, dim)})`;
  const stars = [
    [0.14, 0.2], [0.82, 0.16], [0.68, 0.78], [0.2, 0.74], [0.9, 0.55],
    [0.08, 0.48], [0.36, 0.1], [0.56, 0.88], [0.44, 0.82], [0.74, 0.34],
  ];
  for (const [x, y] of stars) {
    ctx.beginPath();
    ctx.arc(x * size, y * size, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGuideMarks(ctx, centre, dim) {
  ctx.save();
  ctx.strokeStyle = `rgba(190, 205, 245, ${lerp(0.4, 0.24, dim)})`;
  ctx.fillStyle = `rgba(220, 232, 255, ${lerp(0.75, 0.5, dim)})`;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([3, 7]);
  ctx.beginPath();
  ctx.moveTo(centre, centre - RING_RADII[3] - 26);
  ctx.lineTo(centre, centre - RING_RADII[0] + 16);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const radius of RING_RADII) {
    ctx.beginPath();
    ctx.arc(centre, centre - radius, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRing(ctx, centre, ring, isSelected, dim) {
  const radius = RING_RADII[ring.index];
  ctx.save();

  ctx.beginPath();
  ctx.arc(centre, centre, radius, 0, Math.PI * 2);
  if (ring.settled) {
    ctx.strokeStyle = `rgba(168, 200, 255, ${lerp(0.75, 0.5, dim)})`;
    ctx.lineWidth = 2.4;
  } else if (isSelected) {
    ctx.strokeStyle = `rgba(230, 238, 255, ${lerp(0.9, 0.62, dim)})`;
    ctx.lineWidth = 2.6;
    ctx.shadowColor = "rgba(160, 190, 255, 0.8)";
    ctx.shadowBlur = lerp(16, 7, dim);
  } else {
    ctx.strokeStyle = `rgba(150, 170, 220, ${lerp(0.45, 0.3, dim)})`;
    ctx.lineWidth = 1.6;
  }
  ctx.stroke();
  ctx.shadowBlur = 0;

  for (let mark = 0; mark < ring.marks; mark++) {
    const angle = ring.angle + (mark / ring.marks) * Math.PI * 2;
    const x = centre + Math.cos(angle) * radius;
    const y = centre + Math.sin(angle) * radius;
    if (mark === 0) {
      drawKeyGlyph(ctx, x, y, ring.kind, ring.settled, dim);
    } else {
      ctx.fillStyle = `rgba(190, 205, 240, ${lerp(0.55, 0.34, dim)})`;
      ctx.beginPath();
      ctx.arc(x, y, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawKeyGlyph(ctx, x, y, kind, settled, dim) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = settled
    ? `rgba(214, 230, 255, ${lerp(0.98, 0.8, dim)})`
    : `rgba(255, 240, 190, ${lerp(0.98, 0.82, dim)})`;
  ctx.shadowColor = settled ? "rgba(150, 185, 255, 0.9)" : "rgba(255, 225, 150, 0.9)";
  ctx.shadowBlur = lerp(18, 8, dim);

  if (kind === "moon") {
    ctx.beginPath();
    ctx.arc(0, 0, 11, Math.PI * 0.32, Math.PI * 1.68);
    ctx.arc(5.5, -2, 8.6, Math.PI * 1.55, Math.PI * 0.45, true);
    ctx.closePath();
    ctx.fill();
  } else if (kind === "leaf") {
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.5, 12, Math.PI / 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(30, 44, 84, 0.65)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-4, 8);
    ctx.lineTo(4, -8);
    ctx.stroke();
  } else {
    ctx.beginPath();
    for (let point = 0; point < 10; point++) {
      const radius = point % 2 === 0 ? 12.5 : 5.2;
      const angle = -Math.PI / 2 + (point / 10) * Math.PI * 2;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if (point === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawCentreMoon(ctx, centre, dim) {
  ctx.save();
  ctx.translate(centre, centre);
  ctx.fillStyle = `rgba(226, 236, 255, ${lerp(0.9, 0.62, dim)})`;
  ctx.shadowColor = "rgba(170, 200, 255, 0.75)";
  ctx.shadowBlur = lerp(22, 9, dim);
  ctx.beginPath();
  ctx.arc(0, 0, 26, Math.PI * 0.3, Math.PI * 1.7);
  ctx.arc(12, -4, 20, Math.PI * 1.55, Math.PI * 0.45, true);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBreathing(ctx, centre, session, dim) {
  ctx.save();
  if (session.phase === "rest") {
    ctx.fillStyle = `rgba(205, 220, 250, ${lerp(0.95, 0.85, dim)})`;
    ctx.font = "34px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("sleep well", centre, centre + 6);
    ctx.font = "16px Georgia, serif";
    ctx.fillStyle = `rgba(170, 188, 228, ${lerp(0.85, 0.7, dim)})`;
    ctx.fillText("begin again whenever you like", centre, centre + 40);
    ctx.restore();
    return;
  }

  const { fullness } = breathState(session);
  const radius = lerp(72, 150, fullness);
  const glow = ctx.createRadialGradient(centre, centre, 10, centre, centre, radius * 1.7);
  glow.addColorStop(0, `rgba(190, 210, 255, ${lerp(0.5, 0.34, dim)})`);
  glow.addColorStop(1, "rgba(190, 210, 255, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(centre, centre, radius * 1.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = `rgba(215, 230, 255, ${lerp(0.9, 0.72, dim)})`;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(centre, centre, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = `rgba(225, 236, 255, ${lerp(0.9, 0.72, dim)})`;
  ctx.beginPath();
  ctx.arc(centre, centre, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export { TOP_ANGLE };
