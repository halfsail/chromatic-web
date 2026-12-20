<script>
  // Dev-only debug menu, toggled with Cmd+K (Ctrl+K on Windows/Linux).
  // Mounted from +layout.svelte only when `dev` is true.
  // Styled with DialKit's tokens and classes, to match the animation panel.
  import "dialkit/styles.css";
  import { gameStore } from "$lib/state/GameStore.svelte";
  import AnimationPanel from "./AnimationPanel.svelte";
  import { starStep } from "$lib/utils/puzzle.js";
  import { shareText } from "$lib/utils/shareText.js";
  import HelpDialog from "../modals/HelpDialog.svelte";
  import SettingsDialog from "../modals/SettingsDialog.svelte";
  import ShareDialog from "../modals/ShareDialog.svelte";
  import StatsDialog from "../modals/StatsDialog.svelte";
  import * as debug from "./debugActions.svelte.js";

  let open = $state(false);

  // DialKit panel for tuning animations. Stays open across reloads.
  const PANEL_KEY = "debug:animationPanel";
  let tuning = $state(localStorage.getItem(PANEL_KEY) === "true");
  function toggleTuning() {
    tuning = !tuning;
    localStorage.setItem(PANEL_KEY, tuning);
    open = false;
  }
  let busy = $state(false);
  let lastAction = $state("");
  let fill = $state("mixed"); // how added past days turn out

  const p = $derived(gameStore.puzzleState);
  const status = $derived(gameStore.isTutorial ? "tutorial" : gameStore.isWon ? "won" : gameStore.screen);

  function onKeydown(e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      open = !open;
    } else if (open && e.key === "Escape" && !document.querySelector("dialog[open]")) {
      // with a dialog open, Escape closes only that
      open = false;
    }
  }

  // Runs one action at a time; `confirmText` asks first for destructive ones.
  async function run(label, fn, confirmText) {
    if (busy || (confirmText && !confirm(confirmText))) return;
    busy = true;
    try {
      await fn();
      lastAction = `✓ ${label}`;
    } catch (err) {
      console.error(`[debug] ${label}`, err);
      lastAction = `✗ ${label}: ${err.message}`;
    } finally {
      busy = false;
    }
  }

  // The menu's own copies of the game's dialogs, so any of them can be opened
  // from any screen.
  let settings = $state();
  let stats = $state();
  let help = $state();
  let share = $state();
  const dialogs = [
    { label: "Settings", open: () => settings.open() },
    { label: "Stats", open: () => stats.open() },
    { label: "Help", open: () => (gameStore.pauseTimer(), help.open()) },
    { label: "Share", open: () => share.open() },
  ];
  // Same as on the win screen; an unfinished puzzle is shown as a five-star win.
  const result = $derived(
    p &&
      shareText({
        day: gameStore.isRandom ? null : gameStore.selectedDay,
        result: gameStore.settings.relaxedMode ? null : { stars: p.stars ?? 5, moves: p.moves, elapsedMs: p.elapsedMs ?? 0 },
      }),
  );

  // Each star below five costs another `starStep` moves over par.
  const win = (stars) => run(`Win ${stars}★`, () => debug.autoWin((5 - stars) * starStep(p.difficulty)));
</script>

<svelte:window onkeydown={onKeydown} />

{#if tuning}
  <AnimationPanel />
{/if}

{#if p}
  <SettingsDialog bind:this={settings} />
  <StatsDialog bind:this={stats} />
  <HelpDialog bind:this={help} onclose={() => gameStore.resumeTimer()} />
  <ShareDialog bind:this={share} text={result} />
{/if}

{#if open}
  <!-- Not modal: the game stays visible and playable next to it. -->
  <div class="menu dialkit-root" class:left={tuning} data-theme="system" role="dialog" aria-label="Debug menu">
    <header>
      <strong>Debug</strong>
      <span class="status" aria-live="polite" title={lastAction}>{busy ? "Working…" : lastAction}</span>
      <kbd>⌘K</kbd>
      <button class="close" onclick={() => (open = false)} aria-label="Close">
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
      </button>
    </header>

    {#if p}
      <dl class="info">
        <dt>Puzzle</dt><dd>{p.puzzleId} · {gameStore.selectedDay === gameStore.today ? "today" : "past day"}</dd>
        <dt>Status</dt><dd>{status}{p.stars ? ` · ${p.stars}★` : ""}</dd>
        <dt>Moves</dt><dd>{p.moves} · par {p.par} · min {p.minMoves ?? "?"} · hints {p.hints ?? 0}</dd>
        <dt>Streak</dt><dd>{gameStore.streak} (max {gameStore.stats.maxStreak}) · {gameStore.gameHistory.length} history rows</dd>
      </dl>
    {:else}
      <p class="muted">No puzzle loaded on this page.</p>
    {/if}

    <fieldset disabled={busy || !p}>
      <legend>Game state</legend>
      <div class="dialkit-labeled-control full" role="group" aria-label="Game state">
        <div class="dialkit-segmented">
          {#each ["start", "playing", "won", "tutorial"] as s}
            <button class="dialkit-segmented-button" data-active={status === s} aria-pressed={status === s} onclick={() => run(`State → ${s}`, debug.states[s])}>{s}</button>
          {/each}
        </div>
      </div>
      <p class="hint">Only changes the screen; nothing is added to history.</p>
    </fieldset>

    <fieldset>
      <legend>Animations</legend>
      <div class="row">
        <button class="dialkit-button" aria-pressed={tuning} onclick={toggleTuning}>{tuning ? "Close" : "Open"} animation panel</button>
      </div>
      <p class="hint">Closing it goes back to the saved values.</p>
    </fieldset>

    <fieldset disabled={!p}>
      <legend>Dialogs</legend>
      <div class="row">
        {#each dialogs as d}
          <button class="dialkit-button" onclick={d.open}>{d.label}</button>
        {/each}
      </div>
    </fieldset>

    <fieldset disabled={busy}>
      <legend>Levels</legend>
      <div class="row">
        <button class="dialkit-button" onclick={() => run("Daily", () => gameStore.selectDay(gameStore.today))}>Today's daily</button>
        <button class="dialkit-button" onclick={() => run("Random level", async () => { await gameStore.openRandomLevel(); gameStore.play(); })}>Random level</button>
        <button class="dialkit-button" disabled={!p} onclick={() => run("Retry", () => gameStore.retryLevel())}>Retry</button>
      </div>
    </fieldset>

    <fieldset disabled={busy || !p}>
      <legend>Win</legend>
      <div class="row">
        {#each [5, 4, 3, 2, 1] as stars}
          <button class="dialkit-button" onclick={() => win(stars)}>{stars}★</button>
        {/each}
        <button class="dialkit-button" onclick={() => win(1 + Math.floor(Math.random() * 5))} aria-label="Random stars" title="Random stars">
          <svg class="dice" viewBox="0 0 16 16" aria-hidden="true">
            <rect x="2" y="2" width="12" height="12" rx="3" />
            <path d="M5.5 5.5h0M10.5 5.5h0M8 8h0M5.5 10.5h0M10.5 10.5h0" />
          </svg>
        </button>
      </div>
      <p class="hint">Solves the puzzle and records a real win.</p>
    </fieldset>

    <fieldset disabled={busy}>
      <legend>Week bar</legend>
      <div class="dialkit-labeled-control" role="group" aria-label="Added days are">
        <span class="dialkit-labeled-control-label">Added days are</span>
        <div class="dialkit-segmented">
          {#each ["won", "mixed", "missed"] as f}
            <button class="dialkit-segmented-button" data-active={fill === f} aria-pressed={fill === f} onclick={() => (fill = f)}>{f}</button>
          {/each}
        </div>
      </div>
      <div class="row">
        {#each [1, 7, 30] as n}
          <button class="dialkit-button" onclick={() => run(`Added ${n} past day${n > 1 ? "s" : ""}`, () => debug.addPastDays(n, fill))}>+{n} day{n > 1 ? "s" : ""}</button>
        {/each}
        <button class="dialkit-button danger" onclick={() => run("Removed added days", debug.removePastDays)}>Remove</button>
      </div>
      <p class="hint">Adds days before your first one, with fake wins that count toward the streak.</p>
    </fieldset>

    <fieldset disabled={busy}>
      <legend>Reset save file</legend>
      <div class="row">
        <button class="dialkit-button" onclick={() => run("Reset today", debug.resetToday)}>Today</button>
        <button class="dialkit-button" onclick={() => run("Clear past days", debug.clearPastDays)}>Past days</button>
        <button class="dialkit-button" onclick={() => run("Clear achievements", debug.clearAchievements, "Clear all achievements?")}>Achievements</button>
      </div>
      <div class="row joined">
        <button class="dialkit-button" onclick={() => run("Clear progress", debug.clearProgress, "Clear game history, stats, streaks and achievements?")}>History + stats</button>
        <button class="dialkit-button" onclick={() => run("Reset settings", debug.resetSettings, "Reset settings to defaults?")}>Settings</button>
        <button class="dialkit-button danger" onclick={() => run("Wipe", debug.wipeEverything, "Delete the entire save file and reload?")}>Wipe all</button>
      </div>
    </fieldset>
  </div>
{/if}

<style>
  /* A stack of cards with small gaps, like DialKit's panel with several sections.
     The --dial-* and layout values come from .dialkit-root. */
  .menu {
    position: fixed;
    top: 16px;
    right: 16px;
    z-index: 10000; /* above the animation panel, for screens too narrow for both */
    width: min(320px, calc(100vw - 32px));
    max-height: calc(100dvh - 32px);
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: none;
    display: flex;
    flex-direction: column;
    gap: 2px;
    --gap-color: color-mix(in srgb, var(--surface), light-dark(#bbb, #000));
    background: var(--gap-color); /* so the board doesn't show between the cards */
    border-radius: var(--edge);
    box-shadow: var(--dial-shadow);
    color: var(--dial-text-primary);
    font-size: 13px;
    line-height: 18px;

    /* The animation panel takes the right side, so go opposite it. */
    &.left {
      right: auto;
      left: 16px;
    }
  }

  header,
  .info,
  .muted,
  fieldset {
    flex: none;
    margin: 0;
    padding: 0 var(--panel-inset);
    background: var(--surface);
    border-radius: var(--join);
  }

  .menu > :last-child {
    border-radius: var(--join) var(--join) var(--edge) var(--edge);
  }

  header {
    position: sticky;
    top: 0;
    z-index: 2;
    height: 40px;
    display: flex;
    align-items: center;
    gap: 8px;
    border-radius: var(--edge) var(--edge) var(--join) var(--join);
    /* covers the gap below while the cards scroll under it */
    box-shadow: 0 2px var(--gap-color);
  }

  strong {
    padding-left: 2px;
    font-size: 15px;
    font-weight: 600;
    color: var(--dial-text-root);
  }

  .status {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: right;
    font-size: 12px;
    color: var(--dial-text-label);
  }

  kbd {
    padding-inline: 5px;
    border-radius: 4px;
    font: 500 10px/16px system-ui;
    color: var(--dial-text-label);
    background: var(--dial-surface-hover);
  }

  .close {
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    margin-right: -5px;
    padding: 0;
    border: none;
    border-radius: 6px;
    background: transparent;
    color: var(--dial-icon);
    cursor: pointer;

    &:hover {
      background: var(--dial-surface-hover);
    }

    svg {
      width: 16px;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.5;
      stroke-linecap: round;
    }
  }

  .info {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 6px 12px;
    padding-block: 10px;
    padding-inline: calc(var(--panel-inset) + 2px);
    font-size: 12px;

    dt {
      color: var(--dial-text-label);
    }

    dd {
      margin: 0;
      text-align: right;
    }
  }

  fieldset {
    min-width: 0;
    border: none;
    padding-bottom: var(--panel-inset);
  }

  legend {
    float: left; /* keeps it inside the card instead of on its top edge */
    width: 100%;
    padding: 0 2px;
    font-weight: 550;
    line-height: var(--dial-row-height);
    text-box-trim: none; /* global.css trims every element */
    color: var(--dial-text-section);

    & + * {
      clear: both;
    }
  }

  .row {
    display: flex;
    overflow: clip;
    border-radius: var(--dial-radius);

    /* Rows under each other read as one block, split by hairlines. */
    &:has(+ .joined) {
      border-radius: var(--dial-radius) var(--dial-radius) 0 0;
    }

    &.joined {
      border-radius: 0 0 var(--dial-radius) var(--dial-radius);
      box-shadow: inset 0 1px var(--row-line);
    }
  }

  .dialkit-labeled-control + .row {
    margin-top: var(--folder-gap);
  }

  .dialkit-labeled-control .dialkit-segmented {
    margin-right: -7px;
  }

  /* No label: the options share the whole row. */
  .full {
    padding-inline: 3px;

    .dialkit-segmented {
      flex: 1;
      margin: 0;
    }

    .dialkit-segmented-button {
      flex: 1;
    }
  }

  .dialkit-segmented-button {
    padding-block: 4px;
    line-height: 18px;
    border-radius: 6px;
    text-transform: capitalize;

    &:hover {
      color: var(--dial-text-primary);
    }

    &[data-active="true"] {
      background: var(--dial-surface-active);
    }
  }

  .dialkit-button {
    flex: 1 1 auto;
    height: var(--dial-row-height);
    padding: 0 8px;
    border-radius: 0;
    font-weight: 550;
    white-space: nowrap;
    color: var(--dial-text-primary);

    & + & {
      box-shadow: inset 1px 0 var(--row-line);
    }

    &.danger {
      color: light-dark(#c62828, #ff8a80);
    }
  }

  .dice {
    display: block;
    width: 16px;
    margin: auto;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
  }

  button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .hint,
  .muted {
    font-size: 11px;
    line-height: 16px;
    color: var(--dial-text-label);
  }

  .hint {
    margin: 8px 2px 0;
  }

  .muted {
    padding-block: 12px;
  }
</style>
