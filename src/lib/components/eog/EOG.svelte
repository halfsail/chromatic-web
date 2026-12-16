<script>
  import { gameStore } from "$lib/state/GameStore.svelte";
  import { starRating } from "$lib/utils/puzzle.js";
  import { formatDay } from "$lib/utils/days.js";
  import { sink } from "$lib/utils/transitions.js";
  import starIcon from "$lib/assets/icons/star.svg";
  import clockIcon from "$lib/assets/icons/clock.svg";
  import movesIcon from "$lib/assets/icons/moves.svg";
  import hintIcon from "$lib/assets/icons/hint-small.svg";
  import shareIcon from "$lib/assets/icons/share.svg";

  const STARS = 5;

  // Wins saved before ratings existed have no `stars`, so work it out from moves.
  const rating = $derived(
    gameStore.puzzleState.stars ?? starRating(gameStore.puzzleState.moves, gameStore.puzzleState.par),
  );

  // Puzzles saved before hint tracking have no `hints` field.
  const hints = $derived(gameStore.puzzleState.hints ?? 0);

  // Finished puzzles keep their final elapsedMs, e.g. 87000 → "1:27", 3723000 → "1:02:03".
  const time = $derived.by(() => {
    const total = Math.floor((gameStore.puzzleState.elapsedMs ?? 0) / 1000);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = String(total % 60).padStart(2, "0");
    return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
  });

  const stats = $derived([
    { label: "Time", icon: clockIcon, value: time, w: 14, h: 14 },
    { label: "Moves", icon: movesIcon, value: gameStore.puzzleState.moves, w: 14, h: 14 },
    { label: "Hints", icon: hintIcon, value: hints, w: 11.9592, h: 11.9591 },
  ]);

  // The solved gradient as an image: paint one pixel per tile, then let the
  // browser's smoothing blend them as it scales up.
  function gradientImage() {
    const { cols, rows, palette } = gameStore.puzzleState;
    const tiny = document.createElement("canvas");
    tiny.width = cols;
    tiny.height = rows;
    const tctx = tiny.getContext("2d");
    palette.forEach((color, i) => {
      tctx.fillStyle = color;
      tctx.fillRect(i % cols, Math.floor(i / cols), 1, 1);
    });

    const out = document.createElement("canvas");
    out.width = 1080;
    out.height = Math.round((1080 * rows) / cols);
    const ctx = out.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    // Sample from pixel centers so the corner colors reach the image edges.
    ctx.drawImage(tiny, 0.5, 0.5, cols - 1, rows - 1, 0, 0, out.width, out.height);
    return new Promise((resolve) => out.toBlob(resolve, "image/png"));
  }

  // Opens the device's share sheet, or downloads the image where there isn't one.
  async function share() {
    const day = gameStore.selectedDay;
    const title = `Chromatic ${formatDay(day, { month: "long", day: "numeric" })}`;
    const file = new File([await gradientImage()], `chromatic-${day}.png`, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title });
        return;
      } catch (err) {
        if (err.name === "AbortError") return; // closed the share sheet
      }
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    URL.revokeObjectURL(url);
  }
</script>

<section class="eog" transition:sink>
  <div class="result">
    <div class="stars" role="img" aria-label="{rating} out of {STARS} stars" style:--star={`url("${starIcon}")`}>
      {#each { length: STARS }, i}
        <span class="star" class:filled={i < rating}></span>
      {/each}
    </div>
    <button class="share" aria-label="Share" onclick={share}>
      <img src={shareIcon} alt="" width="16.2" height="18.6" />
    </button>
  </div>

  <dl class="stats">
    {#each stats as stat (stat.label)}
      <div class="stat">
        <dt><span class="icon"><img src={stat.icon} alt="" width={stat.w} height={stat.h} /></span>{stat.label}</dt>
        <dd>{stat.value}</dd>
      </div>
    {/each}
  </dl>
</section>

<style>
  .eog {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
  }

  /* Equal side columns keep the stars centered with Share at the edge. */
  .result {
    width: 100%;
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
  }

  .stars {
    grid-column: 2;
    display: flex;
    gap: 8px;
  }

  .star {
    width: 29px;
    height: 28px;
    mask: var(--star) center / contain no-repeat;
    background-color: light-dark(#d3dce6, var(--grey-7));

    &.filled {
      background-color: #f2b705;
    }
  }

  .share {
    all: unset;
    box-sizing: border-box;
    justify-self: end;
    display: grid;
    place-items: center;
    width: 48px;
    height: 48px;
    border: 1px solid light-dark(#eaebec, var(--grey-7));
    border-radius: var(--rad-round);
    cursor: pointer;
    transition: background-color var(--fast) ease, transform var(--fast) ease;

    img {
      display: block;
    }
    &:active {
      transform: scale(0.9);
    }
    &:focus-visible {
      outline: 2px solid var(--text-color-primary);
      outline-offset: 2px;
    }
  }

  .stats {
    display: flex;
    gap: 46px;
    width: 100%;
    max-width: 265px;
    margin: 0;
  }

  .stat {
    flex: 1 1 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
    line-height: normal;
    white-space: nowrap;
  }

  dt {
    display: flex;
    align-items: center;
    gap: 3px;
    font-size: var(--font-sm);
    color: var(--text-color-secondary);
  }

  .icon {
    display: grid;
    place-items: center;
    width: 14px;
    height: 14px;
  }

  dd {
    margin: 0;
    font-size: var(--font-xl);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: var(--text-color-primary);
  }

  @media (prefers-color-scheme: dark) {
    .share img {
      filter: brightness(0) invert(1);
    }
  }

  @media (hover: hover) {
    .share:hover {
      background-color: var(--surface-inset);
    }
  }
</style>
