import { liveQuery } from "dexie";
import { db } from "./db.js";
import { ACHIEVEMENTS } from "./achievements.js";
import { generatePuzzle, localDateKey, moveCost, starRating } from "$lib/utils/puzzle.js";
import { addDays, dayRange, puzzleDate, streaks } from "$lib/utils/days.js";
import { track } from "$lib/utils/analytics.js";

const RANDOM_RANGE_DAYS = 365; // random levels come from the year before the day list starts
const TUTORIAL_SIZE = "easy"; // smaller board for someone's first puzzle

const statusOf = (puzzle) => puzzle.status ?? "playing"; // rows from before `status` existed
const isUnderway = (puzzle) => puzzle.moves > 0 || statusOf(puzzle) !== "playing";

// Most stars, then fewest moves.
const betterWin = (a, b) => ((b.stars ?? 0) - (a.stars ?? 0) || a.attempts - b.attempts) <= 0 ? a : b;

const DEFAULT_STATS = {
  id: "stats",
  gamesPlayed: 0,
  gamesWon: 0,
  currentStreak: 0,
  maxStreak: 0,
  winPercentage: 0,
  totalTimeMs: 0,
  lastPlayedDate: null,
  updatedAt: Date.now(),
  dirty: false,
};

const DEFAULT_SETTINGS = {
  id: "settings",
  theme: "system",
  soundEnabled: true,
  hapticEnabled: true,
  puzzleSize: "normal",
  relaxedMode: false,
  firstDay: null, // where the day list starts: the day this player first opened the game, or the day before if they got the tutorial
  updatedAt: Date.now(),
  dirty: false,
};


class GameStore {
  stats = $state({ ...DEFAULT_STATS });
  settings = $state({ ...DEFAULT_SETTINGS });
  // The puzzle on screen. Each day's progress is its own DB row; a day that
  // hasn't been touched is generated on the fly and saved on its first swap.
  puzzleState = $state(null);
  achievements = $state([]); // unlocked rows only
  gameHistory = $state([]); // every win, newest first
  today = $state(localDateKey());
  now = $state(Date.now()); // ticks every few seconds, for the countdown
  firstDay = $state(null);
  loading = $state(true);

  // Timestamp the timer last (re)started, or null while paused/not started.
  // Kept in memory only; time is folded into puzzleState.elapsedMs on pause/save.
  timerStartedAt = $state(null);

  // Set when the player leaves the start screen. In memory only: on reload,
  // today's puzzle reopens mid-game only if it already has moves.
  started = $state(false);

  // Puzzle date → best win, for the day list.
  wins = $derived.by(() => {
    const best = new Map();
    for (const g of this.gameHistory) {
      if (!g.won) continue;
      const day = puzzleDate(g.puzzleId);
      best.set(day, best.has(day) ? betterWin(best.get(day), g) : g);
    }
    return best;
  });

  // Counted live rather than read from stats, which only update on a win and
  // so can't tell that a streak has since lapsed.
  #streaks = $derived(streaks(dailyWinDays(this.gameHistory), this.today));
  streak = $derived(this.#streaks.current);
  longestStreak = $derived(this.#streaks.max);

  #subs = [];
  #activeSub = null; // live query for the puzzle on screen
  #clock = null;
  #request = 0; // latest day asked for, so a slower earlier load can't replace it
  #openedOn = null; // local day the current puzzle was opened
  #onVisibility = () => {
    if (document.hidden) return this.pauseTimer();
    this.#tick({ returning: true });
    this.resumeTimer();
  };
  #onPageHide = () => this.pauseTimer();

  // Call once, e.g. in your root layout's onMount.
  init() {
    if (this.#subs.length) return; // already initialized

    this.#subs.push(
      liveQuery(() => db.stats.get("stats")).subscribe({
        next: (val) => (this.stats = val ?? { ...DEFAULT_STATS }),
        error: (err) => console.error("stats liveQuery error", err),
      }),
    );

    this.#subs.push(
      liveQuery(() => db.settings.get("settings")).subscribe({
        next: (val) => (this.settings = val ?? { ...DEFAULT_SETTINGS }),
        error: (err) => console.error("settings liveQuery error", err),
      }),
    );

    this.#subs.push(
      liveQuery(() => db.achievements.toArray()).subscribe({
        next: (val) => (this.achievements = val),
        error: (err) => console.error("achievements liveQuery error", err),
      }),
    );

    this.#subs.push(
      liveQuery(() => db.gameHistory.orderBy("dateCompleted").reverse().toArray()).subscribe({
        next: (val) => (this.gameHistory = val),
        error: (err) => console.error("gameHistory liveQuery error", err),
      }),
    );

    document.addEventListener("visibilitychange", this.#onVisibility);
    window.addEventListener("pagehide", this.#onPageHide);
    this.#clock = setInterval(() => this.#tick(), 10_000);

    this.loading = false;
  }

  // Call in onDestroy of whatever component owns the store's lifetime
  // (or skip it if the store lives for the whole app session).
  destroy() {
    this.#subs.forEach((s) => s.unsubscribe());
    this.#subs = [];
    this.#activeSub?.unsubscribe();
    clearInterval(this.#clock);
    document.removeEventListener("visibilitychange", this.#onVisibility);
    window.removeEventListener("pagehide", this.#onPageHide);
  }

  // Advance the clock, and roll over to the new day's puzzle at midnight. A game
  // in progress is never interrupted, and a win screen stays up until the
  // player comes back to the tab.
  #tick({ returning = false } = {}) {
    this.now = Date.now();
    const previous = this.today;
    this.today = localDateKey();
    if (this.today === previous || this.selectedDay !== previous) return;
    if (this.screen === "start" || (returning && this.screen === "win")) this.selectDay(this.today);
  }

  // Take a row from the DB unless memory already has a newer copy of the same
  // puzzle. liveQuery can deliver a row from before the latest in-memory
  // update, which would roll back moves or a finished state.
  #syncActive(row) {
    const mem = this.puzzleState;
    if (!row || !mem || row.puzzleId !== mem.puzzleId) return;
    if ((row.updatedAt ?? 0) <= (mem.updatedAt ?? 0)) return;
    this.puzzleState = row;
  }

  get selectedDay() {
    return this.puzzleState && puzzleDate(this.puzzleState.puzzleId);
  }

  // A first-time player's starter board, until it's won.
  get isTutorial() {
    return Boolean(this.puzzleState?.tutorial) && this.isPlaying;
  }

  // A random level, rather than one from the day list.
  get isRandom() {
    return Boolean(this.puzzleState?.random);
  }

  // ---- Timer ----
  // Total play time = saved elapsedMs + the currently running segment.
  get elapsedMs() {
    const saved = this.puzzleState?.elapsedMs ?? 0;
    return this.timerStartedAt ? saved + (Date.now() - this.timerStartedAt) : saved;
  }

  get timerRunning() {
    return this.timerStartedAt !== null;
  }

  // Rows saved before `status` existed count as in progress.
  get isPlaying() {
    return (this.puzzleState?.status ?? "playing") === "playing";
  }

  get isWon() {
    return this.puzzleState?.status === "won";
  }

  // Which global screen to show: "start" | "playing" | "win".
  get screen() {
    if (this.isWon) return "win";
    return this.started ? "playing" : "start";
  }

  // Leave the start screen. The timer starts on the first swap, or straight
  // away when picking a game back up.
  play() {
    this.started = true;
    this.resumeTimer();
  }

  // Back to the day list, keeping the game's progress.
  async backToStart() {
    await this.pauseTimer();
    this.started = false;
  }

  startTimer() {
    if (this.timerStartedAt || !this.puzzleState || !this.isPlaying || document.hidden) return;
    this.timerStartedAt = Date.now();
  }

  // Resume only if the game is underway (at least one swap made).
  resumeTimer() {
    if (this.started && this.puzzleState?.moves > 0) this.startTimer();
  }

  // Fold the running segment into elapsedMs and persist it.
  async pauseTimer() {
    if (!this.timerStartedAt) return;
    const elapsedMs = this.elapsedMs;
    this.timerStartedAt = null;
    const next = { ...$state.snapshot(this.puzzleState), elapsedMs, updatedAt: Date.now() };
    this.puzzleState = next;
    await this.savePuzzleState(next);
  }

  // Returns the total elapsed time, restarting the running segment from now.
  #takeElapsed() {
    const elapsedMs = this.elapsedMs;
    if (this.timerStartedAt) this.timerStartedAt = Date.now();
    return elapsedMs;
  }

  isUnlocked(key) {
    return this.achievements.some((a) => a.key === key);
  }

  // Reads the stored row rather than this.settings, which still holds the
  // defaults until the settings liveQuery first fires.
  async updateSettings(patch) {
    const current = (await db.settings.get("settings")) ?? DEFAULT_SETTINGS;
    const next = { ...current, ...patch, id: "settings", updatedAt: Date.now(), dirty: true };
    this.settings = next; // update the UI immediately
    await db.settings.put(next);
  }

  // Applies to puzzles that haven't been started, so redraw the one on screen
  // if it's untouched. The tutorial keeps its own size.
  async setPuzzleSize(puzzleSize) {
    await this.updateSettings({ puzzleSize });
    if (!this.puzzleState || isUnderway(this.puzzleState) || this.isTutorial) return;
    if (this.isRandom) this.#activate(this.#newRandom(this.selectedDay, puzzleSize));
    else await this.selectDay(this.selectedDay);
  }

  // ---- Loading puzzles ----

  // App entry point (call on mount): opens today's puzzle, or the tutorial for
  // a first-time player. `force` replaces today's progress with a fresh copy.
  async startNewPuzzle({ force = false } = {}) {
    await this.pauseTimer();
    const request = ++this.#request;
    this.today = localDateKey();
    await this.#loadFirstDay();
    if (force) await db.puzzleState.delete(this.today);

    let puzzle = await this.#loadDay(this.today, { fresh: force });
    // Nobody has won here yet: start them on the tutorial, with no start screen.
    const tutorial = !isUnderway(puzzle) && (await db.gameHistory.count()) === 0;
    if (tutorial) puzzle = await this.#loadTutorial();
    if (request !== this.#request) return;
    this.#activate(puzzle, { started: tutorial || isUnderway(puzzle) });
  }

  // The tutorial is yesterday's puzzle on a smaller board, so today's is still
  // there to play afterwards. Picks up where the player left off after a reload.
  async #loadTutorial() {
    const day = addDays(this.today, -1);
    // The day list starts at the player's first day, so make room for this one.
    if (this.firstDay > day) {
      await this.updateSettings({ firstDay: day });
      this.firstDay = day;
    }
    const saved = await db.puzzleState.get(day);
    if (saved?.moves > 0 && statusOf(saved) === "playing") return saved;
    return this.#newTutorial(day);
  }

  #newTutorial(day) {
    return { ...this.#newPuzzle(day, TUTORIAL_SIZE), tutorial: true };
  }

  // Open a fresh tutorial whatever the player's history, for the debug menu.
  async openTutorial() {
    await this.pauseTimer();
    this.#request++; // drop any day still loading
    this.#activate(this.#newTutorial(addDays(this.today, -1)), { started: true });
  }

  // Show a day's board: untouched, partly solved or won. It waits on the start
  // screen unless `started`.
  async selectDay(day, { started = false } = {}) {
    await this.pauseTimer();
    const request = ++this.#request;
    const puzzle = await this.#loadDay(day);
    if (request === this.#request) this.#activate(puzzle, { started });
  }

  // Show a random level: the unfinished one if there is one, otherwise a new one.
  // It waits on the start screen unless `started`. Does nothing if one is already
  // waiting to be played.
  async openRandomLevel({ started = false } = {}) {
    if (this.isRandom && !this.isWon) return;
    await this.pauseTimer();
    const request = ++this.#request;
    const saved = await db.puzzleState.filter((p) => p.random && p.moves > 0 && statusOf(p) === "playing").first();
    const puzzle = saved ?? this.#newRandom(await this.#randomDay(), await this.#puzzleSize());
    if (request === this.#request) this.#activate(puzzle, { started });
  }

  // A day from before the player's first one that they haven't had yet, so random
  // levels never use up a day in the list or count toward the streak.
  async #randomDay() {
    const last = addDays(this.firstDay, -1);
    const days = dayRange(addDays(last, 1 - RANDOM_RANGE_DAYS), last);
    const played = new Set(await db.puzzleState.toCollection().primaryKeys());
    const unplayed = days.filter((day) => !played.has(day) && !this.wins.has(day));
    const pool = unplayed.length ? unplayed : days;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  #newRandom(day, size) {
    return { ...this.#newPuzzle(day, size), random: true };
  }

  // Restart the puzzle on screen from its original scramble, clearing moves,
  // hints, time and any finished state.
  async retryLevel() {
    const cur = this.puzzleState;
    if (!cur) return;
    await this.pauseTimer();
    const puzzle = { ...this.#newPuzzle(puzzleDate(cur.puzzleId), cur.difficulty), random: this.isRandom };
    await this.savePuzzleState(puzzle);
    this.#activate(puzzle, { started: true });
  }

  #newPuzzle(day, size) {
    return { ...generatePuzzle(day, size), id: day, updatedAt: Date.now() };
  }

  // Saved progress first, then a past win (its row may be gone, but history
  // keeps the result), otherwise a new puzzle at the current size.
  async #loadDay(day, { fresh = false } = {}) {
    if (!fresh) {
      const saved = await db.puzzleState.get(day);
      if (saved && isUnderway(saved)) return saved;
      const won = await db.gameHistory.where("puzzleId").startsWith(day).filter((g) => g.won).toArray();
      if (won.length) return this.#puzzleFromWin(won.reduce(betterWin));
    }
    return this.#newPuzzle(day, await this.#puzzleSize());
  }

  #puzzleFromWin(win) {
    const puzzle = this.#newPuzzle(puzzleDate(win.puzzleId), win.puzzleId.slice(11));
    const solved = puzzle.scramble.map((_, i) => i);
    return {
      ...puzzle,
      scramble: solved,
      lockedIndexes: solved,
      status: "won",
      moves: win.attempts,
      hints: win.hints ?? 0,
      stars: win.stars ?? starRating(win.attempts, puzzle.par, win.hints, puzzle.difficulty),
      elapsedMs: win.timeMs ?? 0,
      completedAt: win.updatedAt ?? null,
    };
  }

  // Remember the first day this player opened the game. For players from before
  // this was stored, use their earliest win or saved puzzle.
  async #loadFirstDay() {
    let firstDay = (await db.settings.get("settings"))?.firstDay;
    if (!firstDay) {
      const earliest = await db.gameHistory.orderBy("dateCompleted").first();
      const saved = await db.puzzleState.toArray();
      const started = saved.map((p) => localDateKey(new Date(p.startedAt)));
      firstDay = [this.today, ...started, ...(earliest ? [earliest.dateCompleted] : [])].sort()[0];
      await this.updateSettings({ firstDay });
    }
    this.firstDay = firstDay;
  }

  // Callers pause the timer first so time is saved on the puzzle being left.
  #activate(puzzle, { started = false } = {}) {
    this.timerStartedAt = null;
    this.#openedOn = localDateKey();
    this.puzzleState = puzzle;
    this.started = started;
    this.#activeSub?.unsubscribe();
    this.#activeSub = liveQuery(() => db.puzzleState.get(puzzleDate(puzzle.puzzleId))).subscribe({
      next: (row) => this.#syncActive(row),
      error: (err) => console.error("puzzleState liveQuery error", err),
    });
    this.resumeTimer(); // no-op unless a saved game is being picked up
  }

  async #puzzleSize() {
    return ((await db.settings.get("settings")) ?? DEFAULT_SETTINGS).puzzleSize;
  }

  // Keeps the caller's updatedAt so the stored row matches what's in memory.
  async savePuzzleState(state) {
    await db.puzzleState.put({
      ...state,
      id: puzzleDate(state.puzzleId),
      updatedAt: state.updatedAt ?? Date.now(),
      dirty: true,
    });
  }

  // `hint`: the swap came from the hint button; counted in `hints` as well as `moves`.
  async applyScramble(scramble, locks, { hint = false } = {}) {
  // $state.snapshot: IndexedDB can't structured-clone a Svelte proxy
  if (!this.isPlaying) return null;
  const cur = $state.snapshot(this.puzzleState);
  const changed = scramble.flatMap((t, i) => (t !== cur.scramble[i] ? [i] : []));
  if (!changed.length) return null;
  this.startTimer(); // timer begins on the first swap
    // if the length checks passes then the locks have also changed
  const next = {
    ...cur,
    scramble,
    lockedIndexes: locks,
    // shuffledColors: scramble.map((t) => cur.palette[t]),
    moves: cur.moves + moveCost(hint, cur.hints ?? 0),
    hints: (cur.hints ?? 0) + (hint ? 1 : 0),
    elapsedMs: this.#takeElapsed(),
    updatedAt: Date.now(),
  };
  this.puzzleState = next;          // update the UI immediately
  if (cur.moves === 0) track("puzzle_start", this.#eventParams(next));
  await this.savePuzzleState(next); // persist
  return next;
}

  // Shared by the start and win events.
  #eventParams(puzzle) {
    const day = puzzleDate(puzzle.puzzleId);
    return {
      puzzle_date: day,
      puzzle_size: puzzle.difficulty,
      is_daily: this.#onItsDay(day),
      is_tutorial: Boolean(puzzle.tutorial),
    };
  }

  // Whether a day's puzzle is being played on that day, for analytics. One opened
  // before midnight and finished just after still counts.
  #onItsDay(day) {
    const today = localDateKey();
    return day === today || (day === addDays(today, -1) && this.#openedOn === day);
  }

  // The main entry point: call this when a puzzle is finished.
  // Marks puzzleState as finished (kept so the end-game screen survives reloads
  // until the next day or a forced new game). Only wins are added to
  // gameHistory; a loss just marks the puzzle finished.
  // timeMs defaults to the timer's total; the timer stops either way.
  async recordGameCompletion({ won, timeMs = this.elapsedMs }) {
    if (!this.isPlaying) return; // already recorded
    this.timerStartedAt = null;
    const now = Date.now();
    const dateCompleted = localDateKey();
    const cur = $state.snapshot(this.puzzleState);
    const day = puzzleDate(cur.puzzleId);
    const stars = won ? starRating(cur.moves, cur.par, cur.hints, cur.difficulty) : 0;

    const finished = {
      ...cur,
      id: day,
      status: won ? "won" : "lost",
      stars,
      elapsedMs: timeMs,
      completedAt: now,
      updatedAt: now,
      dirty: true,
    };
    this.puzzleState = finished; // flip the UI to the end-game screen immediately

    const gameRow = {
      puzzleId: cur.puzzleId,
      keyColors: cur.keyColors,
      dateCompleted,
      // Any day's puzzle counts toward the streak whenever it's won, so playing a
      // missed day repairs it. Random levels don't.
      daily: !cur.random,
      won,
      attempts: cur.moves,
      hints: cur.hints ?? 0,
      par: cur.par,
      minMoves: cur.minMoves,
      stars,
      timeMs,
      updatedAt: now,
      dirty: true,
    };

    if (won) {
      track("puzzle_win", {
        ...this.#eventParams(cur),
        moves: cur.moves,
        hints: gameRow.hints,
        stars,
        time_seconds: Math.round(timeMs / 1000),
      });
    }

    await db.transaction(
      "rw",
      db.puzzleState,
      db.gameHistory,
      db.stats,
      db.achievements,
      async () => {
        // Check the stored row, not just memory: liveQuery can briefly hand back
        // a stale "playing" row, which would let a second call slip through.
        const saved = await db.puzzleState.get(day);
        if (saved && (saved.puzzleId !== cur.puzzleId || statusOf(saved) !== "playing")) return;
        await db.puzzleState.put(finished);
        if (!won) return;
        await db.gameHistory.add(gameRow);
        if (!gameRow.daily) return;
        const newStats = await this.#recomputeStats(dateCompleted);
        await db.stats.put(newStats);
        await this.#checkAchievements(newStats, gameRow);
      },
    );
  }



  // Rebuilds the stats singleton from daily history (rows from before random
  // levels have no `daily` field and are all dailies). Also useful as a
  // standalone "repair" call if the aggregate ever drifts.
  async #recomputeStats(dateCompleted) {
    const all = (await db.gameHistory.toArray()).filter((g) => g.daily !== false);
    const gamesPlayed = all.length;
    const gamesWon = all.filter((g) => g.won).length;
    const totalTimeMs = all.reduce((sum, g) => sum + (g.timeMs ?? 0), 0);

    const { current: currentStreak, max: maxStreak } = streaks(dailyWinDays(all), dateCompleted);

    return {
      id: "stats",
      gamesPlayed,
      gamesWon,
      currentStreak,
      maxStreak,
      winPercentage: gamesPlayed ? Math.round((gamesWon / gamesPlayed) * 1000) / 10 : 0,
      totalTimeMs,
      lastPlayedDate: dateCompleted,
      updatedAt: Date.now(),
      dirty: true,
    };
  }

  async #checkAchievements(stats, lastGame) {
    for (const ach of ACHIEVEMENTS) {
      const already = await db.achievements.get(ach.key);
      if (!already && ach.check(stats, lastGame)) {
        await db.achievements.put({
          key: ach.key,
          unlockedAt: Date.now(),
          updatedAt: Date.now(),
          dirty: true,
        });
        // hook your "achievement unlocked!" toast/animation here
      }
    }
  }
}

// Days whose puzzle was won, on the day or later. Leaves out random levels.
function dailyWinDays(history) {
  return history.filter((g) => g.won && g.daily !== false).map((g) => puzzleDate(g.puzzleId));
}

// Single shared instance — import this wherever you need game data.
export const gameStore = new GameStore();
