<script>
  import chroma from "chroma-js";
  import { gameStore } from "$lib/state/GameStore.svelte";
  import { keyColorsForPuzzle } from "$lib/utils/puzzle.js";
  import { dayRange, formatDay, timeToNextDay } from "$lib/utils/days.js";
  import { sink } from "$lib/utils/transitions.js";
  import crownIcon from "$lib/assets/icons/crown.svg";
  import clockIcon from "$lib/assets/icons/clock-large.svg";

  let scroller;

  // Pressing Play swaps this list for the game controls. While it animates away
  // it's taken out of the layout, pinned where it last sat, so the controls can
  // move in underneath without pushing it. Svelte pauses effects and state
  // updates here once the list is leaving, so the page calls `measure` just
  // before that, and the styles are set directly on the element.
  let restTop = 0;
  export const measure = () => (restTop = scroller.offsetTop);
  const unpin = () => scroller.removeAttribute("style");
  const pin = () =>
    Object.assign(scroller.style, {
      position: "absolute",
      top: `${restTop}px`,
      insetInline: "0",
      margin: "0",
      pointerEvents: "none",
    });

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
  transition:sink
  onoutrostart={pin}
  onintrostart={unpin}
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

    <div class="next">
      <span class="weekday">Next in</span>
      <span class="countdown">
        {timeToNextDay(gameStore.now)}
        <img src={clockIcon} alt="" width="20" height="20" />
      </span>
    </div>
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
  }

  .day {
    cursor: pointer;
    transition: background-color var(--fast) ease;

    &:active .tile {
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
    color: light-dark(rgb(0 0 0 / 0.6), rgb(255 255 255 / 0.6));
  }

  .tile {
    box-sizing: border-box;
    display: grid;
    place-items: center;
    width: 46px;
    height: 56px;
    border: 1px solid light-dark(#9e9ea3, var(--grey-6));
    border-radius: 12px;
    background: light-dark(white, transparent);
    font-size: var(--font-xl);
    font-weight: 700;
    color: light-dark(rgb(0 0 0 / 0.9), rgb(255 255 255 / 0.9));
    transition: transform var(--fast) ease;
  }

  /* Today stands out from missed days, selected or not. */
  .today .weekday,
  .day[aria-pressed="true"] .weekday {
    color: light-dark(rgb(0 0 0 / 0.9), rgb(255 255 255 / 0.9));
  }
  .today .tile,
  .day[aria-pressed="true"] .tile {
    border-color: light-dark(#76767c, var(--grey-5));
  }

  .day[aria-pressed="true"] {
    background: light-dark(rgb(11 69 144 / 0.1), rgb(125 175 245 / 0.22));

    .tile:not(.won) {
      background-color: light-dark(rgb(255 255 255 / 0.5), transparent);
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
    font-weight: 700;
    line-height: 19px;
    white-space: nowrap;
    color: var(--text-color-secondary);
  }

  @media (prefers-color-scheme: dark) {
    .countdown img {
      filter: brightness(1.6);
    }
  }

  @media (hover: hover) {
    .day:not([aria-pressed="true"]):hover {
      background: var(--surface-inset);
    }
  }
</style>
