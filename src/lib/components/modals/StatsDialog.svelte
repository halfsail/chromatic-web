<script>
  import { gameStore } from "$lib/state/GameStore.svelte";
  import { starRating } from "$lib/utils/puzzle.js";
  import { formatDuration } from "$lib/utils/days.js";
  import starIcon from "$lib/assets/icons/star.svg";
  import Dialog from "./Dialog.svelte";
  import PillBtn from "../buttons/PillBtn.svelte";

  let dialog;

  export function open() {
    gameStore.pauseTimer(); // a puzzle can be underway behind this
    dialog.open();
  }

  // Every solved puzzle: dailies, past days and the tutorial.
  const solved = $derived(gameStore.gameHistory.filter((g) => g.won));

  const sum = (value) => solved.reduce((total, g) => total + (value(g) ?? 0), 0);
  const average = (value) => (solved.length ? sum(value) / solved.length : null);

  const averageTime = $derived(average((g) => g.timeMs));
  const averageMoves = $derived(average((g) => g.attempts));
  const hints = $derived(sum((g) => g.hints));

  const days = (n) => `${n} ${n === 1 ? "day" : "days"}`;

  // Puzzles per star rating, best first. Bars are sized against the longest one.
  const ratings = $derived.by(() => {
    const counts = [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: solved.filter((g) => (g.stars ?? starRating(g.attempts, g.par, g.hints)) === stars).length,
    }));
    const most = Math.max(...counts.map((r) => r.count), 1);
    return counts.map((r) => ({ ...r, share: r.count / most }));
  });
</script>

<Dialog bind:this={dialog} label="Stats" onclose={() => gameStore.resumeTimer()}>
  <h2>Stats</h2>

  <dl class="streaks">
    <div class="tile">
      <dt>Current streak</dt>
      <dd>{days(gameStore.streak)}</dd>
    </div>
    <div class="tile">
      <dt>Longest streak</dt>
      <dd>{days(gameStore.longestStreak)}</dd>
    </div>
  </dl>

  <dl class="totals">
    <div>
      <dt>Average time</dt>
      <dd>{averageTime === null ? "–" : formatDuration(averageTime)}</dd>
    </div>
    <div>
      <dt>Average moves</dt>
      <dd>{averageMoves === null ? "–" : Math.round(averageMoves)}</dd>
    </div>
    <div>
      <dt>Total hints used</dt>
      <dd>{hints.toLocaleString("en-US")}</dd>
    </div>
  </dl>

  <section style:--star={`url("${starIcon}")`}>
    <h3>Star distribution</h3>
    <dl class="ratings">
      {#each ratings as { stars, count, share } (stars)}
        <div class="rating">
          <dt aria-label="{stars} {stars === 1 ? 'star' : 'stars'}">{stars}<span class="star"></span></dt>
          <dd>
            <span class="bar" class:empty={!count} style:--share={share}></span>
            {count}
          </dd>
        </div>
      {/each}
    </dl>
  </section>

  <PillBtn label="Done" width="100%" onclick={() => dialog.close()} />
</Dialog>

<style>
  h2,
  h3,
  dl,
  dd {
    margin: 0;
  }

  h2 {
    font-size: var(--font-xl);
  }

  h3 {
    margin-bottom: 0.75rem;
    font-size: var(--font-md);
    font-weight: 500;
    letter-spacing: normal;
  }

  dt {
    color: var(--text-color-secondary);
  }

  dd {
    font-weight: 700;
    color: var(--text-color-primary);
  }

  .streaks {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.5rem;
  }

  .tile {
    padding: 0.75rem clamp(0.5rem, 2.5vw, 1rem); /* narrower on small phones */
    white-space: nowrap;
    border-radius: var(--rad-md);
    background: var(--surface-control);

    dt {
      font-size: var(--font-sm);
    }
    dd {
      font-size: var(--font-xl);
    }
  }

  .totals {
    padding-block: 0.25rem;

    div {
      display: flex;
      justify-content: space-between;
      padding-block: 0.375rem;
    }
    dd {
      font-variant-numeric: tabular-nums;
    }
  }

  .ratings {
    display: grid;
    gap: 0.5rem;
    padding-bottom: 0.5rem;
  }

  .rating {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    font-size: var(--font-sm);
    font-variant-numeric: tabular-nums;

    dt {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    dd {
      flex: 1;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
  }

  .star {
    width: 14px;
    height: 14px;
    mask: var(--star) center / contain no-repeat;
    background: var(--star-filled);
  }

  /* Leaves room for the count after the longest bar. */
  .bar {
    width: calc((100% - 3rem) * var(--share));
    height: 14px;
    border-radius: 0 4px 4px 0;
    background: var(--text-color-primary);

    /* A thin line where the bar would start. */
    &.empty {
      width: 2px;
      border-radius: 0;
      background: var(--edge-control);
    }
  }
</style>
