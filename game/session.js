// Session shape for Lullock: as rings settle, the room dims one step at
// a time. When the last ring rests, the puzzle fades into a short
// breathing cue, and after a few breaths the session closes quietly.

export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;
export const BREATH_COUNT = 3;

export function createSession() {
  return {
    phase: "puzzle",
    dimStep: 0,
    fadeProgress: 0,
    breathElapsed: 0,
  };
}

// 0 at the bright opening, 1 when every ring has settled.
export function dimAmount(session, ringTotal) {
  if (ringTotal <= 0) return 0;
  return Math.min(1, session.dimStep / ringTotal);
}

export function noteRingSettled(session) {
  session.dimStep += 1;
}

export function beginFade(session) {
  if (session.phase === "puzzle") {
    session.phase = "fading";
    session.fadeProgress = 0;
  }
}

// Moves the fade and breathing phases along. The puzzle phase is driven
// by the rings instead, so this only handles what follows them.
export function stepSession(session, seconds) {
  if (session.phase === "fading") {
    session.fadeProgress = Math.min(1, session.fadeProgress + seconds / 2.4);
    if (session.fadeProgress >= 1) {
      session.phase = "breathing";
      session.breathElapsed = 0;
    }
  } else if (session.phase === "breathing") {
    session.breathElapsed += seconds;
    const total = (BREATH_IN_SECONDS + BREATH_OUT_SECONDS) * BREATH_COUNT;
    if (session.breathElapsed >= total) {
      session.phase = "rest";
    }
  }
}

// Where the breathing circle is in its slow swell: 0 fully out,
// 1 fully in, with the matching words for the player.
export function breathState(session) {
  const cycle = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
  const within = session.breathElapsed % cycle;
  if (within < BREATH_IN_SECONDS) {
    const t = within / BREATH_IN_SECONDS;
    return { fullness: easeInOut(t), words: "breathe in" };
  }
  const t = (within - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS;
  return { fullness: 1 - easeInOut(t), words: "breathe out" };
}

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export function hintFor(session, settled, ringTotal) {
  if (session.phase === "breathing") return "Follow the circle, nothing else to do.";
  if (session.phase === "rest") return "The puzzle is quiet now.";
  if (session.phase === "fading") return "Every ring is resting. Let your eyes soften.";
  if (settled === 0) return "Choose a ring, then nudge it until its bright glyph rests at the top.";
  if (settled === 1) return "One ring is resting, and the room is a little dimmer.";
  if (settled < ringTotal) return "More rings are resting, and the room is dimmer still.";
  return "Every ring is resting. Let your eyes soften.";
}
