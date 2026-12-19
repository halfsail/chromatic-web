import { prefersReducedMotion } from "svelte/motion";
import { anim } from "$lib/animations.svelte.js";
import { curve } from "$lib/utils/curves.js";

const FRAME_MS = 1000 / 60;

// The two halves of the day change, for the card leaving the top of the deck and
// the one coming up from under it. Both run for the same time and trade places
// at the turn, when the old card is furthest out. The cards are the same size and
// in the same place; only a won day's is tilted, so both turn from the old card's
// angle (`from`) to the new one's (`to`).
//
// `direction`: -1 slides out to the left, 1 to the right.
export function cardToBack({ direction, width, from, to }) {
  const { distance, tilt, behindScale } = anim.dayChange;
  return deck((out, back) => {
    const aside = out * (1 - back) * direction;
    return (
      `translate: ${aside * distance * width}px;` +
      `rotate: ${from + back * (to - from) + aside * tilt}deg;` +
      `scale: ${1 + back * (behindScale - 1)};` +
      `z-index: ${back ? -1 : 2};`
    );
  });
}

// Keyframes rather than a Svelte transition, which would show the card at its final
// size for a frame before starting.
export function cardToTop({ from, to }) {
  const { behindScale } = anim.dayChange;
  const { duration, at } = deck((out, back) => ({
    rotate: `${from + back * (to - from)}deg`,
    scale: behindScale + back * (1 - behindScale),
    zIndex: 1,
  }));
  const frames = Math.max(Math.ceil(duration / FRAME_MS), 1);
  return { duration, keyframes: Array.from({ length: frames + 1 }, (_, i) => at((i / frames) * duration)) };
}

// `css` gets the progress of each half, 0 to 1 (more while a curve overshoots).
function deck(css) {
  const slideOut = curve(anim.dayChange.slideOut);
  const tuckIn = curve(anim.dayChange.tuckIn);
  const duration = slideOut.ms + tuckIn.ms;
  const at = (ms) => css(slideOut.ease(Math.min(ms / (slideOut.ms || 1), 1)), ms > slideOut.ms ? tuckIn.ease((ms - slideOut.ms) / tuckIn.ms) : 0);
  return { duration, at };
}

// Svelte transition: shrink, slide down and fade. Plays in reverse on the way
// in. With reduced motion, only fades. Has its own curve, without the bounce the
// board has when it resizes.
export function sink() {
  const still = prefersReducedMotion.current;
  const { fade, drop, shrink } = anim.screenChange;
  const { ms, ease } = curve(fade);
  return {
    duration: ms,
    easing: ease,
    css: (t, u) => `opacity: ${t};` + (still ? "" : `transform: translateY(${u * drop}px) scale(${1 - u * shrink});`),
  };
}

// Svelte transition: shrink a little, blur and fade, in place. Plays in reverse on
// the way in. With reduced motion, only fades.
export function recede() {
  const still = prefersReducedMotion.current;
  const { scale, blur } = anim.panelSwap;
  const { ms, ease } = curve(anim.panelSwap.curve);
  return {
    duration: ms,
    easing: ease,
    css: (t, u) => `opacity: ${t};` + (still ? "" : `transform: scale(${1 - u * (1 - scale)}); filter: blur(${u * blur}px);`),
  };
}
