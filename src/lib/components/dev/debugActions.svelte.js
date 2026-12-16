// Dev-only helpers for DebugMenu. Only loaded when `dev` is true (see
// +layout.svelte), so none of this ships in production builds.
import { gameStore } from "$lib/state/GameStore.svelte";
import { db } from "$lib/state/db.js";
import { starRating } from "$lib/utils/puzzle.js";

// Overwrite the on-screen puzzle's status without touching history or stats,
// e.g. to view the end screen or get back to the board.
export async function setStatus(status) {
  await gameStore.pauseTimer();
  const cur = $state.snapshot(gameStore.puzzleState);
  if (!cur || (cur.status ?? "playing") === status) return;
  const next = {
    ...cur,
    status,
    stars: status === "won" ? (cur.stars ?? starRating(cur.moves, cur.par)) : cur.stars,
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
