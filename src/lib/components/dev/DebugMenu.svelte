<script>
  // Dev-only debug menu, toggled with Cmd+K (Ctrl+K on Windows/Linux).
  // Mounted from +layout.svelte only when `dev` is true.
  import { gameStore } from "$lib/state/GameStore.svelte";
  import AnimationPanel from "./AnimationPanel.svelte";
  import { starStep } from "$lib/utils/puzzle.js";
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
  const status = $derived(p?.status ?? "playing");

  function onKeydown(e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      open = !open;
    } else if (open && e.key === "Escape") {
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
</script>

<svelte:window onkeydown={onKeydown} />

{#if tuning}
  <AnimationPanel />
{/if}

{#if open}
  <div class="backdrop" onclick={() => (open = false)} role="presentation"></div>
  <div class="menu" role="dialog" aria-label="Debug menu" aria-modal="true">
    <header>
      <strong>Debug</strong>
      <kbd>⌘K</kbd>
      <button class="close" onclick={() => (open = false)} aria-label="Close">✕</button>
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
      <div class="segmented" role="group" aria-label="Status">
        {#each ["playing", "won", "lost"] as s}
          <button class:active={status === s} onclick={() => run(`Status → ${s}`, () => debug.setStatus(s))}>{s}</button>
        {/each}
      </div>
      <p class="hint">Only changes the screen; nothing is added to history.</p>
    </fieldset>

    <fieldset disabled={busy || !p}>
      <legend>Auto win (records a real win)</legend>
      <div class="row">
        <button onclick={() => run("Auto win", () => debug.autoWin())}>Win now</button>
        <button onclick={() => run("Auto lose", () => debug.autoLose())}>Lose now</button>
      </div>
      <div class="row">
        {#each [5, 4, 3, 2, 1] as stars}
          {@const overPar = (5 - stars) * starStep(p?.difficulty)}
          <button title="Finish at par + {overPar}" onclick={() => run(`Win ${stars}★`, () => debug.autoWin(overPar))}>{stars}★</button>
        {/each}
      </div>
    </fieldset>

    <fieldset>
      <legend>Animations</legend>
      <div class="row">
        <button class:active={tuning} onclick={toggleTuning}>{tuning ? "Close" : "Open"} animation panel</button>
      </div>
      <p class="hint">Closing it goes back to the saved values.</p>
    </fieldset>

    <fieldset disabled={busy}>
      <legend>Levels</legend>
      <div class="row">
        <button onclick={() => run("Daily", () => gameStore.selectDay(gameStore.today))}>Today's daily</button>
        <button onclick={() => run("Random level", async () => { await gameStore.openRandomLevel(); gameStore.play(); })}>Random level</button>
        <button disabled={!p} onclick={() => run("Retry", () => gameStore.retryLevel())}>Retry</button>
      </div>
    </fieldset>

    <fieldset disabled={busy}>
      <legend>Week bar</legend>
      <div class="segmented" role="group" aria-label="Added days are">
        {#each ["won", "mixed", "missed"] as f}
          <button class:active={fill === f} aria-pressed={fill === f} onclick={() => (fill = f)}>{f}</button>
        {/each}
      </div>
      <div class="row">
        {#each [1, 7, 30] as n}
          <button onclick={() => run(`Added ${n} past day${n > 1 ? "s" : ""}`, () => debug.addPastDays(n, fill))}>+{n} day{n > 1 ? "s" : ""}</button>
        {/each}
        <button class="danger" onclick={() => run("Removed added days", debug.removePastDays)}>Remove added</button>
      </div>
      <p class="hint">Adds days before your first one, with fake wins that count toward the streak.</p>
    </fieldset>

    <fieldset disabled={busy}>
      <legend>Reset save file</legend>
      <div class="row">
        <button onclick={() => run("Reset today", debug.resetToday)}>Today's puzzle</button>
        <button onclick={() => run("Clear past days", debug.clearPastDays)}>Past days</button>
        <button onclick={() => run("Clear achievements", debug.clearAchievements, "Clear all achievements?")}>Achievements</button>
      </div>
      <div class="row">
        <button onclick={() => run("Clear progress", debug.clearProgress, "Clear game history, stats, streaks and achievements?")}>History + stats</button>
        <button onclick={() => run("Reset settings", debug.resetSettings, "Reset settings to defaults?")}>Settings</button>
        <button class="danger" onclick={() => run("Wipe", debug.wipeEverything, "Delete the entire save file and reload?")}>Wipe everything</button>
      </div>
    </fieldset>

    <p class="status" aria-live="polite">{busy ? "Working…" : lastAction}</p>
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    background: rgb(0 0 0 / 0.3);
    z-index: 1000;
  }

  .menu {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    z-index: 1001;
    width: min(420px, calc(100vw - 2rem));
    max-height: calc(100dvh - 2rem);
    overflow-y: auto;
    padding: 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    background: var(--surface-raised);
    color: var(--text-color-primary);
    border-radius: var(--rad-md);
    box-shadow: 0 0 0 1px var(--surface-edge), 0 12px 40px rgb(0 0 0 / 0.25);
    font-family: system-ui, sans-serif;
    font-size: var(--font-sm);
  }

  header {
    display: flex;
    align-items: center;
    gap: 0.5rem;

    .close {
      margin-left: auto;
    }
  }

  kbd {
    font-size: var(--font-xs);
    padding: 0.1rem 0.35rem;
    border-radius: 4px;
    background: var(--surface-inset);
    color: var(--text-color-secondary);
  }

  .info {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.2rem 0.75rem;
    margin: 0;
    padding: 0.5rem 0.75rem;
    border-radius: var(--rad-sm);
    background: var(--surface-inset);
    font-family: ui-monospace, monospace;
    font-size: var(--font-xs);

    dt {
      color: var(--text-color-secondary);
    }

    dd {
      margin: 0;
    }
  }

  fieldset {
    border: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }

  legend {
    padding: 0;
    margin-bottom: 0.4rem;
    font-weight: 600;
    font-size: var(--font-xs);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--text-color-secondary);
  }

  .row,
  .segmented {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }

  .segmented button {
    flex: 1;
    text-transform: capitalize;
  }

  button {
    all: unset;
    cursor: pointer;
    padding: 0.4rem 0.7rem;
    border-radius: var(--rad-sm);
    background: var(--surface-inset);
    text-align: center;

    &:hover {
      background: var(--surface-inset-hover);
    }

    &:focus-visible {
      outline: 2px solid var(--text-color-primary);
      outline-offset: 2px;
    }

    &.active {
      background: var(--text-color-primary);
      color: var(--surface-raised);
    }

    &.danger {
      color: #c62828;
    }
  }

  fieldset:disabled button,
  button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .hint,
  .muted,
  .status {
    margin: 0;
    font-size: var(--font-xs);
    color: var(--text-color-secondary);
  }

  .status {
    min-height: 1lh;
  }
</style>
