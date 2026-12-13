<script>
  import { gameStore } from "$lib/state/GameStore.svelte";
  import { keyColorsForPuzzle, localDateKey } from "$lib/utils/puzzle.js";
  import crownIcon from "$lib/assets/icons/crown.svg";

  const todayKey = localDateKey();

  // Sunday → Saturday of the current week, as local "YYYY-MM-DD" keys.
  const weekDays = (() => {
    const today = new Date();
    const offset = today.getDay(); // days since Sunday
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset + i);
      return { date, key: localDateKey(date) };
    });
  })();

  // Puzzle date → that day's key colors, for every day whose puzzle has been
  // won. Keyed by the puzzle's date (start of its puzzleId) rather than when it
  // was won, so a missed day won later still fills in. The streak itself only
  // counts dailies won on the day (see GameStore). History is newest-first, so
  // the first row seen for a date wins. Older rows don't store keyColors, so
  // rebuild them from the seeded puzzleId.
  // gameHistory is kept live by the store's liveQuery, so this updates on a win.
  const wonDays = $derived.by(() => {
    const map = new Map();
    for (const g of gameStore.gameHistory) {
      const day = g.puzzleId.slice(0, 10);
      if (g.won && !map.has(day)) {
        map.set(day, g.keyColors ?? keyColorsForPuzzle(g.puzzleId));
      }
    }
    return map;
  });

  const label = (date) => date.toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" });
</script>

<div class="week-view">
  {#each weekDays as { date, key } (key)}
    {@const colors = wonDays.get(key)}
    {@const isToday = key === todayKey}
    {@const letter = date.toLocaleDateString("en", { weekday: "narrow" })}
    {#if colors}
      <!-- Completed: that day's gradient with a crown -->
      <span
        class="day completed"
        style={colors.map((c, i) => `--c${i}: ${c}`).join("; ")}
        aria-label="{label(date)}, completed"
      >
        <img class="crown" src={crownIcon} alt="" width="14.4501" height="12.2363" />
      </span>
    {:else if isToday}
      <!-- Today, not yet won: today's gradient as a ring -->
      <span class="day today" aria-label="{label(date)}, today"></span>
    {:else if key < todayKey}
      <!-- Missed: click to play that day's puzzle -->
      <button
        class="day missed"
        onclick={() => gameStore.playLevel(key)}
        aria-label="Play {label(date)}"
      >
        <p>{letter}</p>

      </button>
    {:else}
      <span class="day future" aria-label={label(date)}>{letter}</span>
    {/if}
  {/each}
</div>

<style>
  .week-view {
    display: flex;
    gap: .5rem;
    width: 100%;
    max-width: 350px;
    padding: 0 1rem;
    align-items: center;
    justify-content: space-evenly;
  }

  .day {
    aspect-ratio: 1;
    height: 45px;
    display: grid;
    place-items: center;
    border-radius: 10px;
    font-size: 1rem;
    overflow: hidden;
  }

  /* Same corner layout as the board's --levelGradient */
  .completed,
  .today {
    background:
      linear-gradient(135deg, var(--c0, var(--color0)), transparent 75.71%),
      linear-gradient(210deg, var(--c1, var(--color1)), transparent 75.71%),
      linear-gradient(-45deg, var(--c2, var(--color2)), transparent 75.71%),
      linear-gradient(45deg, var(--c3, var(--color3)), transparent 75.71%);
    box-shadow: inset 0 0 0 0.75px var(--surface-inset);
  }

  .crown {
    display: block;
  }

  .today {
    position: relative;

    &::after {
      content: "";
      position: absolute;
      inset: 10px;
      border-radius: 2px;
      background: var(--surface-raised);
    }
  }

  .missed {
    border: 0.75px solid var(--surface-inset);
    background: light-dark(var(--grey-2), var(--grey-8));
    color: light-dark(var(--grey-7), var(--grey-3));
    padding: 0;
    font-family: inherit;
    cursor: pointer;
    transition: background-color var(--fast) ease, transform var(--fast) ease;

    &:active {
      transform: scale(0.95);
    }

    &:focus-visible {
      outline: 2px solid var(--text-color-primary);
      outline-offset: 2px;
    }
  }

  .future {
    border: 1px solid var(--grey-5);
    color: var(--grey-6);
  }

  @media (hover: hover) {
    .missed:hover {
      background-color: light-dark(var(--grey-3), var(--grey-7));
    }
  }
</style>
