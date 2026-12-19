<script>
  import { gameStore } from "$lib/state/GameStore.svelte";
  import { starRating } from "$lib/utils/puzzle.js";
  import { formatDuration } from "$lib/utils/days.js";
  import starIcon from "$lib/assets/icons/star.svg";
  import flameIcon from "$lib/assets/icons/flame.svg";
  import Dialog from "./Dialog.svelte";

  let dialog;

  export function open() {
    gameStore.pauseTimer(); // a puzzle can be underway behind this
    dialog.open();
  }

  // Every solved puzzle: dailies, past days and the tutorial.
  const solved = $derived(gameStore.gameHistory.filter((g) => g.won));

  const average = (value) =>
    solved.length ? solved.reduce((total, g) => total + (value(g) ?? 0), 0) / solved.length : null;

  const averageTime = $derived(average((g) => g.timeMs));
  const averageMoves = $derived(average((g) => g.attempts));

  // Puzzles per star rating. Bars are sized against the tallest one.
  const ratings = $derived.by(() => {
    const counts = [1, 2, 3, 4, 5].map((stars) => ({
      stars,
      count: solved.filter((g) => (g.stars ?? starRating(g.attempts, g.par, g.hints, g.puzzleId.slice(11))) === stars).length,
    }));
    const most = Math.max(...counts.map((r) => r.count), 1);
    return counts.map((r) => ({ ...r, share: r.count / most }));
  });
</script>

<Dialog bind:this={dialog} label="Stats" width="340px" gap="24px" onclose={() => gameStore.resumeTimer()}>
  <h2>Stats</h2>

  <dl class="tiles">
      <div class="tile">
        <dt aria-label="Current streak">Streak</dt>
        <dd>
          {gameStore.streak}
        </dd>
      </div>
    <div class="tile">
      <dt aria-label="Best streak">Best</dt>
      <dd>{gameStore.longestStreak}</dd>
    </div>
    <div class="tile">
      <dt aria-label="Total puzzles solved">Solved</dt>
      <dd>{solved.length.toLocaleString("en-US")}</dd>
    </div>
  </dl>

  <!-- Relax Mode is about playing, not scoring, so it only keeps the tiles. -->
  {#if !gameStore.settings.relaxedMode}
    <dl class="averages">
      <div>
        <dt>Average time</dt>
        <dd>{averageTime === null ? "–" : formatDuration(averageTime)}</dd>
      </div>
      <div>
        <dt>Average moves</dt>
        <dd>{averageMoves === null ? "–" : Math.round(averageMoves)}</dd>
      </div>
    </dl>

    <hr />

    <dl class="ratings" aria-label="Puzzles by star rating" style:--star={`url("${starIcon}")`}>
      {#each ratings as { stars, count, share } (stars)}
        <div class="rating">
          <dt aria-label="{stars} {stars === 1 ? 'star' : 'stars'}"><span class="star"></span>{stars}</dt>
          <dd>
            {count}
            <span class="bar" class:empty={!count} style:--share={share}></span>
          </dd>
        </div>
      {/each}
    </dl>
  {/if}
</Dialog>

<style>
  h2,
  dl,
  dd {
    margin: 0;
  }

  h2,
  dt,
  dd {
    text-box-trim: none;
  }

  h2 {
    font-family: inherit;
    font-size: var(--font-xl);
    font-weight: 450;
    line-height: 28px;
    letter-spacing: normal;
  }

  dt {
    color: var(--text-color-secondary);
  }

  dd {
    font-weight: 590;
    color: var(--text-color-primary);
  }

  .tiles {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }

  /* Labels come first in the markup, but sit under their numbers. */
  .tile,
  .rating {
    display: flex;
    flex-direction: column-reverse;
    align-items: center;
    gap: 8px;
  }

  .tile {
    justify-content: center;
    padding: 1rem .5rem;
    border-radius: 8px;
    background: var(--surface-tile);

    dt {
      font-size: var(--font-sm);
      line-height: 16px;
    }
    dd {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: var(--font-2xl);
      line-height: 24px;
    }
  }

  .averages {
    display: grid;
    gap: 6px;
    line-height: 22px;

    div {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-block: 8px;
    }
    dd {
      font-size: var(--font-xl);
    }
  }

  hr {
    width: 200px;
    height: 2px;
    margin: -1px auto;
    border: none;
    border-radius: 1px;
    background: var(--surface-tile);
  }

  .ratings {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 1.5rem;
    height: 200px; /* stays the same however tall the bars are */
    font-size: 13px;
    line-height: 18px;
  }

  .rating {
    dt {
      display: flex;
      align-items: center;
      gap: 4px;
      font-weight: 700;
      color: var(--text-color-tile);
    }
    dd {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      width: 100%;
      font-weight: 510;
      color: var(--text-color-secondary);
    }
  }

  .star {
    width: 13px;
    height: 11px;
    mask: var(--star) center / contain no-repeat;
    background: var(--star-filled);
  }

  .bar {
    width: 100%;
    height: max(156px * var(--share), 8px);
    border-radius: 15px;
    background: linear-gradient(var(--star-filled), var(--star-light));

    /* A thin line where the bar would start. */
    &.empty {
      height: 4px;
      background: var(--surface-control);
    }
  }
</style>
