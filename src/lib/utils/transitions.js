import { prefersReducedMotion } from "svelte/motion";
import { anim } from "$lib/animations.svelte.js";
import { curve } from "$lib/utils/curves.js";

// Svelte transition: shrink, slide down and fade. Plays in reverse on the way
// in. With reduced motion, only fades. The board resize shares its curve, so
// everything that moves between the start and playing screens reads as one.
export function sink() {
  const still = prefersReducedMotion.current;
  const { curve: transition, drop, shrink } = anim.screenChange;
  const { ms, ease } = curve(transition);
  return {
    duration: ms,
    easing: ease,
    css: (t, u) => `opacity: ${t};` + (still ? "" : `transform: translateY(${u * drop}px) scale(${1 - u * shrink});`),
  };
}
