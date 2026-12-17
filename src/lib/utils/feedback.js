import { gameStore } from "$lib/state/GameStore.svelte";

// Sound and vibration for each thing that can happen on the board. Vibration
// patterns are in milliseconds: on, off, on…
const FEEDBACK = {
  pickUp: { sound: "lock.mp3", vibration: 30 },
  swap: { sound: "lock_48k.mp3", vibration: 70 },
  correct: { sound: "correct_spot.mp3", vibration: [30, 20, 30] },
  win: { sound: "kirakira.mp3", vibration: [40, 30, 40, 30, 40] },
};

let context = null;
const buffers = {};

async function load(name, file) {
  try {
    const response = await fetch(`./audio/${file}`);
    buffers[name] = await context.decodeAudioData(await response.arrayBuffer());
  } catch (err) {
    console.warn(`Couldn't load the ${name} sound`, err);
  }
}

// Browsers only allow sound after a tap or click, and phones can suspend it
// again when the app is in the background, so this runs on every one.
function unlock() {
  if (!window.AudioContext) return;
  if (!context) {
    // Play alongside the player's music instead of pausing it (Safari only).
    if (navigator.audioSession) navigator.audioSession.type = "ambient";
    context = new AudioContext();
    for (const [name, { sound }] of Object.entries(FEEDBACK)) load(name, sound);
  }
  if (context.state !== "running") context.resume().catch(() => {});
}

// Call once on mount. Returns a function that undoes it.
export function initFeedback() {
  const events = ["pointerdown", "touchend", "click", "keydown"];
  for (const event of events) window.addEventListener(event, unlock, true);
  return () => {
    for (const event of events) window.removeEventListener(event, unlock, true);
  };
}

// iPhone browsers can't vibrate. Desktop ones say they can but have no motor,
// so also check for a touch screen.
export const canVibrate = () =>
  typeof navigator.vibrate === "function" && window.matchMedia("(pointer: coarse)").matches;

// `name` is a key of FEEDBACK. Follows the player's settings.
export function playFeedback(name) {
  const { soundEnabled, hapticEnabled } = gameStore.settings;
  if (soundEnabled && buffers[name] && context.state === "running") {
    const source = context.createBufferSource();
    source.buffer = buffers[name];
    source.connect(context.destination);
    source.start();
  }
  if (hapticEnabled && canVibrate()) navigator.vibrate(FEEDBACK[name].vibration);
}
