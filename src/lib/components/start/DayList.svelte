<script>
  import chroma from "chroma-js";
  import { gameStore } from "$lib/state/GameStore.svelte";
  import { keyColorsForPuzzle } from "$lib/utils/puzzle.js";
  import { dayRange, formatDay, timeToNextDay } from "$lib/utils/days.js";
  import crownIcon from "$lib/assets/icons/crown.svg";
  import clockIcon from "$lib/assets/icons/clock-large.svg";

  let scroller;

  // One tile per day, from the player's first day to today.
  const days = $derived(
    dayRange(gameStore.firstDay ?? gameStore.today, gameStore.today).map((key) => {
      const win = gameStore.wins.get(key);
      // Older history rows don't store keyColors, so rebuild them from the seed.
      const colors = win && (win.keyColors ?? keyColorsForPuzzle(win.puzzleId));
      return {
        key,
        colors,
        middle: colors && chroma.average([...colors], "rgb").hex(),
        weekday: formatDay(key, { weekday: "short" }),
        number: Number(key.slice(8)),
        label: formatDay(key, { weekday: "long", month: "long", day: "numeric" }),
      };
    }),
  );

  // Fallback for browsers without CSS contrast-color()
  const isLight = (color) => chroma(color).luminance() > 0.4;

  // Keep the selected day in view: jump there on load, glide after that.
  let shown = false;
  $effect(() => {
    gameStore.selectedDay;
    gameStore.isRandom;
    days.length;
    const tile = scroller.querySelector("[aria-pressed='true']");
    const left = tile ? tile.offsetLeft - (scroller.clientWidth - tile.offsetWidth) / 2 : scroller.scrollWidth;
    const still = !shown || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.scrollTo({ left, behavior: still ? "instant" : "smooth" });
    shown = true;
  });
</script>

<div
  class="dayList"
  role="group"
  aria-label="Puzzles by day"
  bind:this={scroller}
>
  <div class="row">
    {#each days as day (day.key)}
      <button
        class="day"
        class:today={day.key === gameStore.today}
        aria-pressed={day.key === gameStore.selectedDay}
        aria-label="{day.label}{day.key === gameStore.today ? ', today' : ''}{day.colors ? ', won' : ''}"
        onclick={() => gameStore.selectDay(day.key)}
      >
        <span class="weekday">{day.weekday}</span>
        {#if day.colors}
          <span
            class="tile won"
            style="{day.colors.map((c, i) => `--c${i}: ${c}`).join('; ')}; --middle: {day.middle}"
            style:--crown={`url("${crownIcon}")`}
          >
            <span class="crown" class:onLight={isLight(day.middle)}></span>
          </span>
        {:else}
          <span class="tile">{day.number}</span>
        {/if}
      </button>
    {/each}

    <!-- While the player waits for the next day, this offers a random level. -->
    <button
      class="next"
      aria-pressed={gameStore.isRandom}
      aria-label="Random level. Next puzzle in {timeToNextDay(gameStore.now)}"
      onclick={() => gameStore.openRandomLevel()}
    >
      <span class="weekday">Next in</span>
      <span class="countdown">
        {timeToNextDay(gameStore.now)}
        <img src={clockIcon} alt="" width="20" height="20" />
      </span>
    </button>
  </div>
</div>

<style>
  /* Runs to the screen's edges, past the page's side padding. */
  .dayList {
    align-self: stretch;
    position: relative;
    margin-inline: calc(-1 * var(--sidePadding));
    padding-block: 4px; /* room for focus rings */
    margin-block: -4px;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
    flex-shrink: 0;
  }

  .row {
    display: flex;
    gap: 14px;
    width: max-content;
    margin-inline: auto; /* a short list sits in the middle */
    padding-inline: var(--sidePadding);
  }

  .day,
  .next {
    all: unset;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    min-width: 60px;
    padding-block: 10px;
    border-radius: 14px;
    flex-shrink: 0;
    cursor: pointer;
    transition: background-color var(--fast) ease;

    &:active :is(.tile, .countdown) {
      transform: scale(0.95);
    }
    &:focus-visible {
      outline: 2px solid var(--text-color-primary);
    }
  }

  .weekday {
    font-size: var(--font-sm);
    font-weight: 590;
    line-height: 17px;
    white-space: nowrap;
    color: var(--text-color-secondary);
  }

  .tile {
    box-sizing: border-box;
    display: grid;
    place-items: center;
    width: 46px;
    height: 56px;
    border: 1px solid var(--edge-tile);
    border-radius: 12px;
    font-size: var(--font-xl);
    font-weight: 700;
    color: var(--text-color-tile);
    transition: transform var(--fast) ease;
  }

  .next {
    padding-inline: 8px;
  }

  /* Today stands out from missed days, selected or not. */
  .today .weekday,
  [aria-pressed="true"] :is(.weekday, .countdown),
  .today .tile,
  .day[aria-pressed="true"] .tile {
    color: var(--text-color-primary);
  }

  [aria-pressed="true"] {
    background: var(--surface-control);

    .tile {
      border-color: var(--edge-tile-selected);
    }
  }

  /* Corner to corner on a 46 × 56 tile, in the same order as the solved board */
  .tile.won {
    border: none;
    background:
      linear-gradient(129.4deg, var(--c0), transparent 75.7%),
      linear-gradient(230.6deg, var(--c1), transparent 75.7%),
      linear-gradient(50.6deg, var(--c2), transparent 75.7%),
      linear-gradient(-50.6deg, var(--c3), transparent 75.7%),
      var(--c2);
  }

  .crown {
    width: 17.34px;
    height: 14.688px;
    mask: var(--crown) center / contain no-repeat;
    background-color: white;

    &.onLight {
      background-color: black;
    }
  }

  /* Black or white, whichever contrasts more with the middle of the tile. */
  @supports (color: contrast-color(red)) {
    .crown,
    .crown.onLight {
      background-color: contrast-color(var(--middle));
    }
  }

  .countdown {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    height: 56px;
    font-size: var(--font-xl);
    font-weight: 700;
    line-height: 24px;
    white-space: nowrap;
    color: var(--text-color-secondary);
    transition: transform var(--fast) ease;
  }

  [aria-pressed="true"] .countdown img {
    filter: brightness(0);
  }

  @media (prefers-color-scheme: dark) {
    .countdown img {
      filter: brightness(1.92);
    }
    [aria-pressed="true"] .countdown img {
      filter: brightness(0) invert(1);
    }
  }

  @media (hover: hover) {
    :is(.day, .next):not([aria-pressed="true"]):hover {
      background: var(--surface-hover);
    }
  }
</style>
