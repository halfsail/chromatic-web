// Turns a DialKit transition (a Bézier easing or a spring, durations in
// seconds) into something Svelte, GSAP, WAAPI and CSS can all use.

// Easing function for CSS's cubic-bezier(x1, y1, x2, y2).
function bezier([x1, y1, x2, y2]) {
  const at = (a, b, s) => 3 * (1 - s) ** 2 * s * a + 3 * (1 - s) * s * s * b + s ** 3;
  return (t) => {
    if (t <= 0 || t >= 1) return t <= 0 ? 0 : 1;
    // x only ever increases, so bisect for the point where it equals t.
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (at(x1, x2, mid) < t) lo = mid;
      else hi = mid;
    }
    return at(y1, y2, (lo + hi) / 2);
  };
}

// Simulate a spring from 0 to 1 until it settles. Springs given as
// visualDuration + bounce use the same conversion as Motion.
function spring({ visualDuration, bounce = 0, stiffness = 200, damping = 25, mass = 1 }) {
  if (visualDuration !== undefined) {
    const frequency = (2 * Math.PI) / (Math.max(visualDuration, 0.01) * 1.2);
    stiffness = frequency ** 2;
    damping = 2 * Math.min(Math.max(1 - bounce, 0.05), 1) * frequency;
    mass = 1;
  }
  const STEP = 0.001;
  const MAX_SECONDS = 5;
  const points = [0];
  let x = 0;
  let v = 0;
  while (points.length < MAX_SECONDS / STEP) {
    v += ((stiffness * (1 - x) - damping * v) / mass) * STEP;
    x += v * STEP;
    points.push(x);
    if (Math.abs(1 - x) < 0.001 && Math.abs(v) < 0.01) break;
  }
  const last = points.length - 1;
  return {
    seconds: last * STEP,
    ease: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : points[Math.round(t * last)]),
  };
}

// The same, as props for NumberFlow.
export function numberTiming(transition) {
  const { ms: duration, css: easing } = curve(transition);
  return { transformTiming: { duration, easing }, opacityTiming: { duration, easing } };
}

// `seconds` for GSAP, `ms` for Svelte and WAAPI, `ease` as a function, and
// `css` as a timing function.
export function curve(transition) {
  if (transition.type === "spring") {
    const { seconds, ease } = spring(transition);
    const stops = Array.from({ length: 41 }, (_, i) => +ease(i / 40).toFixed(4));
    return { seconds, ms: seconds * 1000, ease, css: `linear(${stops.join(", ")})` };
  }
  const { duration, ease } = transition;
  return { seconds: duration, ms: duration * 1000, ease: bezier(ease), css: `cubic-bezier(${ease.join(", ")})` };
}
