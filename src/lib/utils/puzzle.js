// puzzleGenerator.js
import { levels } from "./levels.js"; // your array of color palettes
import { getColors } from "./colorUtils.js"; // your color utility functions

export const DIFFICULTY_LEVELS = {
  easy:   { rows: 5, cols: 4, locks: 5 },
  normal: { rows: 6, cols: 5, locks: 7 },
  medium: { rows: 6, cols: 6, locks: 9 },
  hard:   { rows: 7, cols: 7, locks: 13 },
};

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fisher-Yates, returns a new array (no lock logic needed)
function shuffle(arr, rand) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Shuffles only the unlocked values; locked ones stay at their own index.
function shuffleWithLocks(arr, rand, lockedSet) {
  const movable = arr.filter((_, i) => !lockedSet.has(i));
  const shuffled = shuffle(movable, rand);

  let s = 0;
  return arr.map((v, i) => (lockedSet.has(i) ? v : shuffled[s++]));
}

// "YYYY-MM-DD" in the player's local timezone (toISOString() would give UTC,
// rolling the day over at UTC midnight instead of local midnight).
export function localDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// Goes through the palettes in order, one a day, the same for every board size.
// Adding, removing or reordering levels changes the colors of
// past days too.
const FIRST_PALETTE_DAY = "2025-01-01";

function pickKeyColors(dateKey) {
  const days = Math.abs(Date.parse(dateKey) - Date.parse(FIRST_PALETTE_DAY)) / 86_400_000;
  const colorIndex = days % levels.length;
  return { colorIndex, keyColors: levels[colorIndex] };
}

// Key colors for a puzzleId like "2026-10-11-medium".
export function keyColorsForPuzzle(puzzleId) {
  return pickKeyColors(puzzleId.slice(0, 10)).keyColors;
}

// Fewest swaps that solve a scramble: tiles minus permutation cycles.
// Each swap can put at most one extra cycle in place, and swapping a tile
// straight into its slot always does, so this is exact. Placed tiles are
// 1-cycles, so locks don't change the count.
export function minSwaps(scramble) {
  const seen = new Array(scramble.length).fill(false);
  let cycles = 0;
  for (let i = 0; i < scramble.length; i++) {
    if (seen[i]) continue;
    cycles++;
    for (let j = i; !seen[j]; j = scramble[j]) seen[j] = true;
  }
  return scramble.length - cycles;
}

// Par is the most swaps that still earn five stars: the fewest that solve the
// board, which grows with its size, plus 5 to spare.
export const parFor = (minMoves) => minMoves + 5;

// Past par, stars go one at a time, evenly spaced: one every this many swaps.
// Bigger boards get more room: 2 on 4×5, 3 on 5×6, 4 on 6×6 and 5 on 7×7.
export function starStep(size) {
  const { rows, cols, locks } = DIFFICULTY_LEVELS[size] ?? DIFFICULTY_LEVELS.medium;
  return Math.round((rows * cols - locks) / 7);
}

const MAX_STARS = 5;
const starsForSwaps = (moves, par, size) => MAX_STARS - Math.max(Math.ceil((moves - par) / starStep(size)), 0);

// Using any hints takes off one star, but a win always earns at least one.
export function starRating(moves, par, hints = 0, size) {
  return Math.max(starsForSwaps(moves, par, size) - (hints > 0 ? 1 : 0), 1);
}

// For the controls while playing: the stars a player can still earn, and how many
// swaps they have left before losing the next one (null once only one is left).
export function starsInPlay({ moves, par, hints, difficulty, scramble }) {
  // It takes at least one more swap to finish, unless this one just did.
  const atBest = isSolved(scramble) ? moves : moves + 1;
  const stars = starRating(atBest, par, hints, difficulty);
  if (stars === 1) return { stars, swapsLeft: null };
  const lost = MAX_STARS - starsForSwaps(atBest, par, difficulty);
  return { stars, swapsLeft: par + lost * starStep(difficulty) - moves };
}

// How many moves a swap adds. The first hint costs a star instead (see
// starRating), so only the ones after it count double.
export function moveCost(isHint, hintsUsed) {
  return isHint && hintsUsed > 0 ? 2 : 1;
}

export const isSolved = (arr) => arr.every((v, i) => v === i);

const isSorted = (arr) => arr.every((v, i) => i === 0 || arr[i - 1] < v);

/**
 * @param {Date|string} date        Date object or "YYYY-MM-DD"
 * @param {string} difficulty       key of DIFFICULTY_LEVELS
 */
export function generatePuzzle(date, difficulty = "medium") {
  const cfg = DIFFICULTY_LEVELS[difficulty] ?? DIFFICULTY_LEVELS.medium;
  const { rows, cols, locks } = cfg;
  const total = rows * cols;

  const dateKey =
    typeof date === "string" ? date : localDateKey(date);
  const rand = mulberry32(hashString(`${dateKey}:${difficulty}`));

  // 1. Pick the color palette for the day
  const { colorIndex, keyColors } = pickKeyColors(dateKey);
  console.log(cols)
  const palette = getColors(keyColors, cols, rows); // full color matrix for rendering


  // 2. Pick locked cells (they stay in their solved position)
const allIndexes = Array.from({ length: total }, (_, i) => i);
const lockedIndexes = shuffle(allIndexes, rand)
  .slice(0, locks)
  .sort((a, b) => a - b);
const lockedSet = new Set(lockedIndexes);

// 3. Full-length scramble with locked tiles kept in place
let scramble = shuffleWithLocks(allIndexes, rand, lockedSet);
while (isSolved(scramble)) {
  scramble = shuffleWithLocks(allIndexes, rand, lockedSet);
}

const minMoves = minSwaps(scramble);
const par = parFor(minMoves);

// 4. Colors in scrambled order
// const shuffledColors = scramble.map((tile) => palette[tile]);

  // 3. Movable tiles = every index that isn't locked
  // const movable = allIndexes.filter((i) => !lockedSet.has(i));

  // // 4. Scramble them (length = rows * cols - locks)
  // let scramble = shuffle(movable, rand);
  // while (isSorted(scramble)) scramble = shuffle(movable, rand); // never start solved
  // // make new array of hexcolors  from the scramble indexes and the palette
  // let shuffledColors = [];
  // for (let i = 0; i < palette.length; i++) {
  //   shuffledColors.push(palette[scramble[i]]);
  //   console.log(palette[scramble[i]])
  // }
  
  
  console.log("puzzle generated")

  return {
    puzzleId: `${dateKey}-${difficulty}`,
    difficulty,
    rows,
    cols,
    minMoves,
    par,
    colorIndex,
    keyColors,
    palette,
    lockedIndexes,
    scramble,
    moves: 0,
    hints: 0,
    startedAt: Date.now(),
    elapsedMs: 0,
    status: "playing", // "playing" | "won" | "lost"
    completedAt: null,
  };
}

// Helper: turn the puzzle into the full board layout for rendering.
// board[cellPosition] = tile number sitting there.
export function buildBoard({ rows, cols, lockedIndexes, scramble }) {
  const lockedSet = new Set(lockedIndexes);
  let s = 0;
  return Array.from({ length: rows * cols }, (_, pos) =>
    lockedSet.has(pos) ? pos : scramble[s++],
  );
}