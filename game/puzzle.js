// Ring state for Lullock: four concentric rings, each carrying one bright
// key glyph among quieter marks. A ring is settled when its key glyph
// rests at the top of the mandala. Nothing here counts, scores, or fails;
// a ring simply turns, drifts a little, and eventually comes to rest.

export const TOP_ANGLE = -Math.PI / 2;
export const SETTLE_TOLERANCE = 0.13;
export const NUDGE_STEP = 0.105;

const GLYPH_KINDS = ["moon", "star", "leaf", "star"];

// Starting offsets are fixed so every session opens on the same calm
// arrangement, a little way from rest.
const START_OFFSETS = [0.62, -0.94, 1.24, -0.52];
const DRIFT_SPEEDS = [0.011, -0.009, 0.013, -0.01];

export function createRings() {
  return GLYPH_KINDS.map((kind, index) => ({
    index,
    kind,
    angle: TOP_ANGLE + START_OFFSETS[index],
    targetAngle: TOP_ANGLE,
    driftSpeed: DRIFT_SPEEDS[index],
    settled: false,
    settleDwell: 0,
    marks: 8,
  }));
}

export function angleGap(a, b) {
  let gap = a - b;
  while (gap > Math.PI) gap -= Math.PI * 2;
  while (gap < -Math.PI) gap += Math.PI * 2;
  return gap;
}

export function isNearRest(ring) {
  return Math.abs(angleGap(ring.angle, ring.targetAngle)) <= SETTLE_TOLERANCE;
}

export function nudgeRing(ring, direction) {
  if (ring.settled) return;
  ring.angle += direction * NUDGE_STEP;
}

export function turnRingBy(ring, delta) {
  if (ring.settled) return;
  ring.angle += delta;
}

// Advance every unsettled ring by its slow drift, then let any ring that
// has lingered near the top ease the last little way into place. Returns
// the rings that settled during this step so the session can dim and
// the audio can chime.
export function stepRings(rings, seconds) {
  const newlySettled = [];
  for (const ring of rings) {
    if (ring.settled) continue;
    ring.angle += ring.driftSpeed * seconds;
    if (isNearRest(ring)) {
      ring.settleDwell += seconds;
      // A gentle pull toward rest, never a snap.
      ring.angle += angleGap(ring.targetAngle, ring.angle) * Math.min(1, seconds * 2.2);
      if (ring.settleDwell >= 0.55) {
        ring.angle = ring.targetAngle;
        ring.settled = true;
        newlySettled.push(ring);
      }
    } else {
      ring.settleDwell = 0;
    }
  }
  return newlySettled;
}

export function settledCount(rings) {
  return rings.filter((ring) => ring.settled).length;
}

export function allSettled(rings) {
  return rings.every((ring) => ring.settled);
}
