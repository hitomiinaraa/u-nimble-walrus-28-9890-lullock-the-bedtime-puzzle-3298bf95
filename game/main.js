// Lullock's entry point: wires the rings, the session, the drawing, and
// the sound together, and listens for the player's nudges. The loop is
// deliberately unhurried; nothing here rewards speed.

import {
  createRings,
  nudgeRing,
  turnRingBy,
  stepRings,
  settledCount,
  allSettled,
  angleGap,
} from "./puzzle.js";
import {
  createSession,
  dimAmount,
  noteRingSettled,
  beginFade,
  stepSession,
  breathState,
  hintFor,
} from "./session.js";
import { drawScene, RING_RADII } from "./render.js";
import {
  createAudio,
  ensureAudioStarted,
  setDimLevel,
  playSettleChime,
  setMuted,
} from "./audio.js";

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const hintEl = document.getElementById("hint");
const breathLabelEl = document.getElementById("breathLabel");
const muteButton = document.getElementById("muteButton");
const restartButton = document.getElementById("restartButton");

let rings = createRings();
let session = createSession();
let selectedIndex = 0;
const audio = createAudio();
let dragState = null;
let lastFrameTime = null;

function refreshChrome() {
  const dim = dimAmount(session, rings.length);
  document.body.style.background = dim < 0.5 ? "#101a38" : "#070d22";
  hintEl.textContent = hintFor(session, settledCount(rings), rings.length);
  if (session.phase === "breathing") {
    breathLabelEl.textContent = breathState(session).words;
  } else if (session.phase === "rest") {
    breathLabelEl.textContent = "";
  } else {
    breathLabelEl.textContent = "";
  }
  muteButton.textContent = audio.muted ? "sound: off" : "sound: on";
}

function restartSession() {
  rings = createRings();
  session = createSession();
  selectedIndex = 0;
  dragState = null;
  setDimLevel(audio, 0);
  refreshChrome();
}

function selectRing(index) {
  selectedIndex = Math.max(0, Math.min(rings.length - 1, index));
}

function chooseNextUnsettled() {
  const next = rings.find((ring) => !ring.settled);
  if (next) selectedIndex = next.index;
}

function handleSettled(newlySettled) {
  for (const ring of newlySettled) {
    noteRingSettled(session);
    playSettleChime(audio, ring.index);
  }
  if (newlySettled.length > 0) {
    setDimLevel(audio, dimAmount(session, rings.length));
    chooseNextUnsettled();
    if (allSettled(rings)) beginFade(session);
    refreshChrome();
  }
}

function frame(now) {
  if (lastFrameTime === null) lastFrameTime = now;
  const seconds = Math.min(0.05, (now - lastFrameTime) / 1000);
  lastFrameTime = now;

  if (session.phase === "puzzle") {
    handleSettled(stepRings(rings, seconds));
  }
  stepSession(session, seconds);
  if (session.phase === "breathing" || session.phase === "rest") refreshChrome();

  drawScene(ctx, canvas.width, rings, selectedIndex, session, dimAmount(session, rings.length));
  requestAnimationFrame(frame);
}

function wakeAudio() {
  ensureAudioStarted(audio);
  setDimLevel(audio, dimAmount(session, rings.length));
}

window.addEventListener("keydown", (event) => {
  const key = event.key;
  if (key === "m" || key === "M") {
    setMuted(audio, !audio.muted);
    refreshChrome();
    return;
  }
  if (key === "r" || key === "R") {
    restartSession();
    return;
  }
  if (session.phase !== "puzzle") return;

  if (key === "ArrowUp" || key === "w" || key === "W") {
    selectRing(selectedIndex - 1);
    event.preventDefault();
  } else if (key === "ArrowDown" || key === "s" || key === "S") {
    selectRing(selectedIndex + 1);
    event.preventDefault();
  } else if (key === "ArrowLeft" || key === "a" || key === "A") {
    wakeAudio();
    nudgeRing(rings[selectedIndex], -1);
    event.preventDefault();
  } else if (key === "ArrowRight" || key === "d" || key === "D") {
    wakeAudio();
    nudgeRing(rings[selectedIndex], 1);
    event.preventDefault();
  }
});

function pointerAngle(event) {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * canvas.width - canvas.width / 2;
  const y = ((event.clientY - rect.top) / rect.height) * canvas.height - canvas.height / 2;
  return { angle: Math.atan2(y, x), distance: Math.hypot(x, y) };
}

function ringAtDistance(distance) {
  let best = 0;
  let bestGap = Infinity;
  RING_RADII.forEach((radius, index) => {
    const gap = Math.abs(distance - radius);
    if (gap < bestGap) {
      bestGap = gap;
      best = index;
    }
  });
  return best;
}

canvas.addEventListener("pointerdown", (event) => {
  if (session.phase !== "puzzle") return;
  wakeAudio();
  const { angle, distance } = pointerAngle(event);
  const index = ringAtDistance(distance);
  selectRing(index);
  dragState = { index, lastAngle: angle };
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", (event) => {
  if (!dragState || session.phase !== "puzzle") return;
  const { angle } = pointerAngle(event);
  // Dragging turns the ring slowly, at most a gentle step per move.
  const delta = Math.max(-0.06, Math.min(0.06, angleGap(angle, dragState.lastAngle)));
  turnRingBy(rings[dragState.index], delta);
  dragState.lastAngle = angle;
});

canvas.addEventListener("pointerup", () => {
  dragState = null;
});

canvas.addEventListener("pointercancel", () => {
  dragState = null;
});

muteButton.addEventListener("click", () => {
  wakeAudio();
  setMuted(audio, !audio.muted);
  refreshChrome();
});

restartButton.addEventListener("click", () => {
  restartSession();
});

// A small handle for local play-testing: it only reads state and asks
// rings to rest, the same things a patient player would do slowly.
window.lullock = {
  state() {
    return {
      phase: session.phase,
      dimStep: session.dimStep,
      selectedIndex,
      muted: audio.muted,
      rings: rings.map((ring) => ({
        index: ring.index,
        kind: ring.kind,
        settled: ring.settled,
        gap: angleGap(ring.angle, ring.targetAngle),
      })),
    };
  },
  restRing(index) {
    const ring = rings[index];
    if (ring && !ring.settled) ring.angle = ring.targetAngle + 0.04;
  },
  select(index) {
    selectRing(index);
  },
  restart() {
    restartSession();
  },
};

refreshChrome();
requestAnimationFrame(frame);
