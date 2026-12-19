// Dev-only helpers for DebugMenu. Only loaded when `dev` is true (see
// +layout.svelte), so none of this ships in production builds.
import { gameStore } from "$lib/state/GameStore.svelte";
import { db } from "$lib/state/db.js";
import { generatePuzzle, starRating, starStep } from "$lib/utils/puzzle.js";
import { addDays, dayRange } from "$lib/utils/days.js";

// Overwrite the on-screen puzzle's status without touching history or stats,
// e.g. to view the end screen or get back to the board.
export async function setStatus(status) {
  await gameStore.pauseTimer();
  const cur = $state.snapshot(gameStore.puzzleState);
  if (!cur || (cur.status ?? "playing") === status) return;
  const next = {
    ...cur,
    status,
    stars: status === "won" ? (cur.stars ?? starRating(cur.moves, cur.par, cur.hints, cur.difficulty)) : cur.stars,
    completedAt: status === "playing" ? null : Date.now(),
    updatedAt: Date.now(),
  };
  gameStore.puzzleState = next;
  await gameStore.savePuzzleState(next);
}

// Solve the on-screen puzzle and record a real win (history, stats, streak).
// `overPar` sets the final move count to par + overPar, so a star rating can be
// picked; null keeps the moves already made plus the solving swap.
export async function autoWin(overPar = null) {
  if (!gameStore.isPlaying) await gameStore.retryLevel();
  const cur = $state.snapshot(gameStore.puzzleState);
  const solved = cur.scramble.map((_, i) => i);
  // applyScramble adds one move for the solving swap
  const moves = overPar === null ? cur.moves : Math.max(cur.par + overPar - 1, 0);
  gameStore.puzzleState = { ...cur, moves, updatedAt: Date.now() };
  await gameStore.applyScramble(solved, solved);
  await gameStore.recordGameCompletion({ won: true });
}

export async function autoLose() {
  if (!gameStore.isPlaying) await gameStore.retryLevel();
  await gameStore.recordGameCompletion({ won: false });
}

// ---- Past days, for testing the week bar ----

// Start the week bar `count` days earlier and fill the new days with wins.
// `fill`: "won" (every day), "mixed" (about two in three) or "missed" (none).
// Fake wins are tagged `debug` so removePastDays can take them out again. They
// count as dailies, so they show up in the streak too.
export async function addPastDays(count, fill) {
  const first = gameStore.firstDay ?? gameStore.today;
  const newFirst = addDays(first, -count);
  const size = gameStore.settings.puzzleSize;
  const wins = dayRange(newFirst, addDays(first, -1))
    .filter((day) => !gameStore.wins.has(day))
    .filter(() => fill === "won" || (fill === "mixed" && Math.random() < 0.65))
    .map((day) => fakeWin(day, size));
  await db.gameHistory.bulkAdd(wins);
  await gameStore.updateSettings({
    firstDay: newFirst,
    debugRealFirstDay: gameStore.settings.debugRealFirstDay ?? first,
  });
  gameStore.firstDay = newFirst;
}

function fakeWin(day, size) {
  const { puzzleId, keyColors, par, minMoves } = generatePuzzle(day, size);
  const attempts = par + Math.floor(Math.random() * (starStep(size) * 4 + 2));
  return {
    puzzleId,
    keyColors,
    dateCompleted: day,
    daily: true,
    won: true,
    attempts,
    hints: 0,
    par,
    minMoves,
    stars: starRating(attempts, par, 0, size),
    timeMs: 60_000 + Math.floor(Math.random() * 240_000),
    updatedAt: Date.parse(day),
    debug: true,
  };
}

// Take out the fake wins and put the first day back. Real wins stay.
export async function removePastDays() {
  await db.gameHistory.filter((g) => g.debug).delete();
  const first = gameStore.settings.debugRealFirstDay;
  if (first) {
    await gameStore.updateSettings({ firstDay: first, debugRealFirstDay: null });
    gameStore.firstDay = first;
  }
  if (gameStore.selectedDay !== gameStore.today) await gameStore.selectDay(gameStore.today);
}

// ---- Save file resets ----

export const resetToday = () => gameStore.startNewPuzzle({ force: true });

// Saved boards for every day but today. Wins stay in history.
export async function clearPastDays() {
  await db.puzzleState.where("id").notEqual(gameStore.today).delete();
  await gameStore.selectDay(gameStore.today);
}

// History, stats and achievements together: stats are rebuilt from history,
// so clearing one without the other leaves them out of sync.
export async function clearProgress() {
  await db.transaction("rw", db.gameHistory, db.stats, db.achievements, async () => {
    await db.gameHistory.clear();
    await db.stats.clear();
    await db.achievements.clear();
  });
}

export const clearAchievements = () => db.achievements.clear();

export const resetSettings = () => db.settings.clear();

// Delete the whole IndexedDB database and start over from a fresh load.
export async function wipeEverything() {
  gameStore.destroy();
  await db.delete();
  location.reload();
}
