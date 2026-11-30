// Sound for Lullock, made entirely with WebAudio: a low warm pad that
// thins as the session dims, and one soft chime when a ring settles.
// No audio files, nothing sudden, and a mute the player controls.

const CHIME_NOTES = [523.25, 587.33, 659.25, 783.99];

export function createAudio() {
  return {
    context: null,
    master: null,
    padGain: null,
    muted: false,
    started: false,
  };
}

// Browsers only allow sound after a gesture, so the pad begins on the
// player's first nudge, click, or key press.
export function ensureAudioStarted(audio) {
  if (audio.started) {
    if (audio.context && audio.context.state === "suspended") audio.context.resume();
    return;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;
  const context = new AudioCtor();
  const master = context.createGain();
  master.gain.value = audio.muted ? 0 : 0.16;
  master.connect(context.destination);

  const padGain = context.createGain();
  padGain.gain.value = 0.5;
  const warmth = context.createBiquadFilter();
  warmth.type = "lowpass";
  warmth.frequency.value = 620;
  padGain.connect(warmth);
  warmth.connect(master);

  for (const frequency of [196, 246.94, 293.66]) {
    const voice = context.createOscillator();
    voice.type = "sine";
    voice.frequency.value = frequency;
    const voiceGain = context.createGain();
    voiceGain.gain.value = 0.16;
    voice.connect(voiceGain);
    voiceGain.connect(padGain);
    voice.start();
  }

  // A very slow swell so the pad breathes rather than sits still.
  const swell = context.createOscillator();
  swell.frequency.value = 0.07;
  const swellDepth = context.createGain();
  swellDepth.gain.value = 0.12;
  swell.connect(swellDepth);
  swellDepth.connect(padGain.gain);
  swell.start();

  audio.context = context;
  audio.master = master;
  audio.padGain = padGain;
  audio.started = true;
}

// The pad follows the dimming: full at the opening, a hush by the end.
export function setDimLevel(audio, dimAmount) {
  if (!audio.started || !audio.master) return;
  const target = audio.muted ? 0 : 0.16 * (1 - dimAmount * 0.72);
  audio.master.gain.setTargetAtTime(target, audio.context.currentTime, 1.4);
}

export function playSettleChime(audio, ringIndex) {
  if (!audio.started || audio.muted) return;
  const context = audio.context;
  const note = CHIME_NOTES[ringIndex % CHIME_NOTES.length];
  const bell = context.createOscillator();
  bell.type = "sine";
  bell.frequency.value = note;
  const envelope = context.createGain();
  const now = context.currentTime;
  envelope.gain.setValueAtTime(0, now);
  envelope.gain.linearRampToValueAtTime(0.22, now + 0.04);
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
  bell.connect(envelope);
  envelope.connect(audio.master);
  bell.start(now);
  bell.stop(now + 2.8);
}

export function setMuted(audio, muted) {
  audio.muted = muted;
  if (audio.started && audio.master) {
    audio.master.gain.setTargetAtTime(muted ? 0 : 0.16, audio.context.currentTime, 0.3);
  }
}
