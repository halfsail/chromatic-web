// Every tunable animation value, in DialKit's config format so the dev panel
// (dev/AnimationPanel.svelte) can edit them live and its Save button can write
// them back here. Keep this a plain object: Save can't follow computed values.
//
// Sliders are [value, min, max, step]. All times are in seconds.
// Components read the plain values from `anim` below, never from `dials`.
export const dials = {
  // Moving between the start, playing and win screens.
  screenChange: {
    _collapsed: true,
    curve: { type: "spring", visualDuration: 0.3, bounce: 0.5 }, // the board resizing
    fade: { type: "spring", visualDuration: 0.3, bounce: 0 }, // panel and day list; no bounce
    boardScale: [0.78, 0.5, 1, 0.01], // board's size off the playing screen; smaller still if space is tight
    drop: [49, 0, 160, 1], // px the leaving panels slide down
    shrink: [0.29, 0, 0.6, 0.01],
  },
  // The Play button and the results trading places while browsing days: one recedes
  // into a blur as the other comes forward out of it.
  panelSwap: {
    _collapsed: true,
    curve: { type: "easing", duration: 0.35, ease: [0.33, 1, 0.68, 1] },
    scale: [0.83, 0.5, 1],
    blur: [2, 0, 20, 0.5], // px
  },
  // The finished board on the win screen: a tilted card with a glow.
  winCard: {
    _collapsed: true,
    tilt: [-2.5, -15, 15, 0.5], // degrees
    glow: [0.2, 0, 1, 0.01],
  },
  // Picking another day: the old board slides aside, then tucks in behind the new
  // one as that comes to the top, like moving a card to the bottom of a deck.
  dayChange: {
    _collapsed: true,
    slideOut: { type: "easing", duration: 0.15, ease: [0.33, 1, 0.68, 1] },
    tuckIn: { type: "easing", duration: 0.25, ease: [0.34, 1.3, 0.64, 1] },
    distance: [0.45, 0, 1.2, 0.01], // as a share of the board's width
    tilt: [5, 0, 30, 0.5], // degrees, at the far end of the slide
    behindScale: [0.92, 0.5, 1, 0.01], // size of whichever card is underneath
  },
  // Timer and hint button popping in once the day list is mostly gone.
  controlsIn: {
    _collapsed: true,
    curve: { type: "easing", duration: 0.25, ease: [0.34, 1.56, 0.64, 1] },
    delay: [0.08, 0, 1, 0.01],
    startScale: [0.95, 0, 1, 0.01],
  },
  // Tiles going from grey to color. Each waits a random time up to `stagger`.
  colorIn: {
    _collapsed: true,
    duration: [0.25, 0, 2, 0.01],
    stagger: [0.2, 0, 2, 0.01],
  },
  drag: {
    _collapsed: true,
    scale: [1.2, 1, 1.6, 0.01],
    pickUp: { type: "easing", duration: 0.15, ease: [0.33, 1, 0.67, 1] },
    missedDrop: { type: "easing", duration: 0.32, ease: [0.25, 1, 0.5, 1] },
  },
  // A tile that's been tapped, waiting for the one to swap it with.
  select: {
    _collapsed: true,
    scale: [1.1, 1, 1.6, 0.01],
  },
  swap: {
    _collapsed: true,
    curve: { type: "easing", duration: 0.32, ease: [0.33, 1, 0.67, 1] },
    bend: [0.35, -1, 1, 0.01], // how far paths bow out, as a share of the distance
    lift: [0.06, 0, 0.5, 0.01], // extra scale at the top of the displaced tile's arc
  },
  hint: {
    _collapsed: true,
    curve: { type: "easing", duration: 0.45, ease: [0.65, 0, 0.35, 1] },
    startScale: [1.15, 1, 1.6, 0.01],
  },
  // A star shrinking away as the player runs out of swaps for it. The curve swells
  // the star a little first.
  starLost: {
    _collapsed: true,
    curve: { type: "easing", duration: 0.5, ease: [0.6, -0.5, 0.7, 0.3] },
    turn: [-40, -180, 180, 5], // degrees
  },
  // The stars popping in one by one on the win screen, only right after a win.
  starsIn: {
    _collapsed: true,
    curve: { type: "easing", duration: 0.35, ease: [0.34, 1.56, 0.64, 1] },
    delay: [0.25, 0, 1, 0.01], // lets the panel arrive first
    stagger: [0.06, 0, 0.3, 0.01],
    startScale: [0.6, 0, 1, 0.01],
  },
  // The win screen's stars when browsing from one solved day to another: only the
  // ones that differ move, gained ones from the left and lost ones from the right.
  starsChange: {
    _collapsed: true,
    gain: { type: "easing", duration: 0.35, ease: [0.34, 1.56, 0.64, 1] },
    lose: { type: "easing", duration: 0.25, ease: [0.33, 1, 0.68, 1] },
    stagger: [0.05, 0, 0.3, 0.01],
    turn: [-40, -180, 180, 5], // degrees
  },
  // The pop when a tile lands in its correct place.
  settle: {
    _collapsed: true,
    scale: [1.08, 1, 1.5, 0.01],
    duration: [0.12, 0.02, 0.6, 0.01], // each way
  },
  tile: {
    _collapsed: true,
    corners: [0.2, 0, 1, 0.01], // corners rounding while dragged
    lock: [0.2, 0, 1, 0.01],
    boardFade: [0.35, 0, 2, 0.01], // tiles melting into the gradient on a win
  },
  // Settings, stats and help rising into place, and sinking back as they close.
  dialog: {
    _collapsed: true,
    enter: { type: "easing", duration: 0.35, ease: [0.22, 1, 0.36, 1] },
    leave: { type: "easing", duration: 0.2, ease: [0.22, 1, 0.36, 1] },
    scale: [0.94, 0.5, 1, 0.01], // size it starts from
    rise: [16, 0, 120, 1], // px
  },
  // Digits rolling over: the swaps left, and the date in the header.
  numbers: {
    _collapsed: true,
    swaps: { type: "easing", duration: 0.2, ease: [0.23, 1, 0.32, 1] },
    date: { type: "easing", duration: 0.25, ease: [0.23, 1, 0.32, 1] },
  },
  // Buttons and hover states, as the --fast, --slow and --hover-ease variables.
  interface: {
    _collapsed: true,
    fast: [0.15, 0, 1, 0.01],
    slow: [0.25, 0, 2, 0.01],
    hoverCurve: {
      type: "select",
      options: [
        { value: "shoot", label: "Shoot ease" },
        { value: "custom", label: "Custom" },
      ],
      default: "custom",
    },
    customCurve: { type: "easing", duration: 0.25, ease: [0.23, 1, 0.32, 1] }, // only its shape is used
  },
};

// The values alone: sliders lose their range, selects become their default.
function valuesOf(config) {
  const entries = Object.entries(config).filter(([key]) => key !== "_collapsed");
  return Object.fromEntries(
    entries.map(([key, entry]) => {
      if (Array.isArray(entry)) return [key, entry[0]];
      if (entry.type === "select") return [key, entry.default];
      return [key, entry.type ? { ...entry } : valuesOf(entry)];
    }),
  );
}

export const anim = $state(valuesOf(dials));

// Used by the dev panel: show tuned values, or with none go back to the code's.
export const tune = (values = valuesOf(dials)) => Object.assign(anim, values);
