<script>
  import chroma from "chroma-js";
  import { innerWidth } from "svelte/reactivity/window";
  import { gameStore } from "$lib/state/GameStore.svelte";
  import { keyColorsForPuzzle } from "$lib/utils/puzzle.js";
  import { dayRange, formatDay, timeToNextDay } from "$lib/utils/days.js";
  import crownIcon from "$lib/assets/icons/crown.svg";
  import clockIcon from "$lib/assets/icons/clock-large.svg";

  // Phones scroll the whole bar. On wider screens only the days scroll, and
  // "Next in" stays put beside them.
  let bar;
  let strip;

  // Fallback for browsers without CSS contrast-color()
  const inkOn = (color) => (chroma.contrast(color, "white") > chroma.contrast(color, "black") ? "white" : "black");

  // One tile per day, from the player's first day to today.
  const days = $derived(
    dayRange(gameStore.firstDay ?? gameStore.today, gameStore.today).map((key) => {
      const win = gameStore.wins.get(key);
      // Older history rows don't store keyColors, so rebuild them from the seed.
      const colors = win && (win.keyColors ?? keyColorsForPuzzle(win.puzzleId));
      const average = colors && chroma.average([...colors], "rgb").hex();
      return {
        key,
        colors,
        average,
        weekday: formatDay(key, { weekday: "short" }),
        number: Number(key.slice(8)),
        label: formatDay(key, { weekday: "long", month: "long", day: "numeric" }),
      };
    }),
  );

  // Widths of the fades at the ends of the days, which shrink to nothing as each
  // end is reached. Always 0 on phones, where the days don't scroll on their own.
  let fadeStart = $state(0);
  let fadeEnd = $state(0);
  function updateFades() {
    const { scrollLeft, scrollWidth, clientWidth } = strip;
    fadeStart = Math.min(Math.max(scrollLeft, 0), 65);
    fadeEnd = Math.min(Math.max(scrollWidth - clientWidth - scrollLeft, 0), 28);
  }

  // Let an ordinary mouse wheel scroll the days sideways. Sideways swipes on a
  // trackpad already do, and ctrl + wheel is a zoom.
  function onWheel(e) {
    if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    const box = strip.scrollWidth > strip.clientWidth ? strip : bar;
    if (box.scrollWidth <= box.clientWidth) return;
    e.preventDefault();
    const unit = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? 32 : 1; // some browsers count lines, not pixels
    box.scrollLeft += e.deltaY * unit;
  }

  // Keep the selected day in view: jump there on load, glide after that. With
  // "Next in" selected, that's the end of the list.
  let shown = false;
  $effect(() => {
    gameStore.selectedDay;
    gameStore.isRandom;
    days.length;
    innerWidth.current;
    const day = bar.querySelector(".day[aria-pressed='true']");
    const left = day ? day.offsetLeft - (day.offsetParent.clientWidth - day.offsetWidth) / 2 : strip.scrollWidth;
    const still = !shown || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Only one of these can scroll, depending on the screen's width.
    for (const box of [bar, strip]) box.scrollTo({ left, behavior: still ? "instant" : "smooth" });
    updateFades();
    shown = true;
  });
</script>

<div
  class="dayList"
  role="group"
  aria-label="Puzzles by day"
  bind:this={bar}
  onwheel={onWheel}
  style:--fadeStart="{fadeStart}px"
  style:--fadeEnd="{fadeEnd}px"
>
  <div class="row">
    <div class="days" bind:this={strip} onscroll={updateFades}>
      {#each days as day (day.key)}
        <button
          class="day"
          class:today={day.key === gameStore.today}
          aria-pressed={day.key === gameStore.selectedDay}
          aria-label="{day.label}{day.key === gameStore.today ? ', today' : ''}{day.colors ? ', won' : ''}"
          onclick={() => gameStore.selectDay(day.key)}
        >
          {#if day.colors}
            <span
              class="tile won"
              style={day.colors.map((c, i) => `--c${i}: ${c}`).join("; ")}
              style:--average={day.average}
              style:--fallbackInk={inkOn(day.average)}
              style:--crown={`url("${crownIcon}")`}
            >
              <span class="crown"></span>
              <span class="weekday">{day.weekday}</span>
            </span>
          {:else}
            <span class="tile">
              <span class="number">{day.number}</span>
              <span class="weekday">{day.weekday}</span>
            </span>
          {/if}
        </button>
      {/each}
    </div>

    <!-- While the player waits for the next day, this offers a random level. -->
    <button
      class="next"
      aria-pressed={gameStore.isRandom}
      aria-label="Random level. Next puzzle in {timeToNextDay(gameStore.now)}"
      onclick={() => gameStore.openRandomLevel()}
    >
      <span class="countdown">
        <span class="weekday">Next in</span>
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

  .row,
  .days {
    display: flex;
    gap: 8px;
  }

  .row {
    width: max-content;
    margin-inline: auto; /* a short list sits in the middle */
    padding-inline: var(--sidePadding);
  }

  .day,
  .next {
    all: unset;
    box-sizing: border-box;
    height: 72px;
    padding: 4px; /* room for the selected tile to grow */
    border-radius: 14px;
    flex-shrink: 0;
    cursor: pointer;
    transition: background-color var(--fast) ease;

    &:active {
      --press: 0.95;
    }
    &:focus-visible {
      outline: 2px solid var(--text-color-primary);
    }
  }

  .next {
    padding-inline: 16px;
  }

  .tile,
  .countdown {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 64px;
    white-space: nowrap;
    transform: scale(calc(var(--size, 1) * var(--press, 1)));
    transition: transform var(--fast) ease;
  }

  .tile {
    gap: 8px;
    width: 48px;
    border: 1px solid var(--edge-tile);
    border-radius: 10px;
  }

  .number,
  .countdown {
    font-size: var(--font-xl);
    font-weight: 700;
  }

  .number {
    line-height: 14px;
    text-box: trim-both cap alphabetic; /* only as tall as the digits, like the crown */
    color: var(--text-color-tile);
  }

  .weekday {
    font-size: var(--font-xs);
    font-weight: 400;
    line-height: 14px;
    color: var(--text-color-secondary);
  }

  .countdown {
    gap: 4px;
    line-height: 24px;
    color: var(--text-color-secondary);
  }

  /* Today stands out from missed days, selected or not. */
  .today :is(.number, .weekday),
  [aria-pressed="true"] :is(.number, .weekday, .countdown) {
    color: var(--text-color-primary);
  }

  /* The selected tile grows to fill its button: 48px wide to 56px. */
  [aria-pressed="true"] {
    --size: calc(56 / 48);
  }

  /* Corner to corner on a 48 × 64 tile, in the same order as the solved board */
  .tile.won {
    --ink: var(--fallbackInk);
    border: none;
    background:
      linear-gradient(126.9deg, var(--c0), transparent 75.7%),
      linear-gradient(233.1deg, var(--c1), transparent 75.7%),
      linear-gradient(53.1deg, var(--c2), transparent 75.7%),
      linear-gradient(-53.1deg, var(--c3), transparent 75.7%),
      var(--c2);

    /* Black or white, whichever contrasts more with the gradient's average color */
    @supports (color: contrast-color(red)) {
      --ink: contrast-color(var(--average));
    }

    .weekday {
      color: var(--ink);
    }
  }

  .crown {
    width: 17.34px;
    height: 14.688px;
    mask: var(--crown) center / contain no-repeat;
    background-color: var(--ink);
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

  @media (hover: hover) and (pointer: fine) {
    :is(.day, .next):not([aria-pressed="true"]):hover {
      background: var(--surface-hover);
    }
  }

  /* Tablet and desktop: the days scroll in a strip centered on the page, with
     "Next in" fixed to its right. */
  @media (width >= 768px) {
    .dayList {
      align-self: center;
      width: max-content;
      max-width: min(552px, 100vw - 256px); /* leaves room for "Next in" at its widest */
      padding: 0;
      margin: 0;
      overflow: visible;

      /* Blurs the days where they fade out */
      &::before,
      &::after {
        content: "";
        position: absolute;
        inset-block: 0;
        backdrop-filter: blur(4px);
        pointer-events: none;
      }
      &::before {
        left: 0;
        width: var(--fadeStart);
        mask: linear-gradient(to right, black 17.7%, transparent);
      }
      &::after {
        right: 0;
        width: var(--fadeEnd);
        mask: linear-gradient(to left, black 17.7%, transparent);
      }
    }

    .row {
      display: block;
      width: auto;
      padding: 0;
    }

    .days {
      position: relative;
      padding: 4px 24px; /* 4px of room for focus rings */
      margin-block: -4px;
      overflow-x: auto;
      overscroll-behavior-x: contain;
      scrollbar-width: none;
      mask: linear-gradient(
        to right,
        transparent calc(var(--fadeStart) * 0.177),
        black var(--fadeStart),
        black calc(100% - var(--fadeEnd)),
        transparent calc(100% - var(--fadeEnd) * 0.177)
      );
    }

    .next {
      position: absolute;
      top: 0;
      left: calc(100% + 11px);

      /* Divider */
      &::before {
        content: "";
        position: absolute;
        left: -14px;
        top: 16px;
        width: 1.5px;
        height: 40px;
        border-radius: 1px;
        background: var(--edge-tile);
      }

      :is(.weekday, .countdown) {
        color: var(--text-color-primary);
      }
      .countdown img {
        filter: brightness(0);

        @media (prefers-color-scheme: dark) {
          filter: brightness(0) invert(1);
        }
      }
    }
  }
</style>
