<script>
  import { gameStore } from "$lib/state/GameStore.svelte";
  import { starRating } from "$lib/utils/puzzle.js";
  import { formatDay, formatDuration } from "$lib/utils/days.js";
  import { recede } from "$lib/utils/transitions.js";
  import { anim } from "$lib/animations.svelte.js";
  import { curve } from "$lib/utils/curves.js";
  import RoundBtn from "../buttons/RoundBtn.svelte";
  import starIcon from "$lib/assets/icons/star.svg";
  import clockIcon from "$lib/assets/icons/clock.svg";
  import movesIcon from "$lib/assets/icons/moves.svg";
  import hintIcon from "$lib/assets/icons/wand-small.svg";
  import shareIcon from "$lib/assets/icons/share.svg";

  const STARS = 5;

  // The stars pop in right after a win; coming back to a won day is quiet.
  const justWon = Date.now() - (gameStore.puzzleState.completedAt ?? 0) < 1000;
  const pop = $derived.by(() => {
    const { ms, css } = curve(anim.starsIn.curve);
    return `${ms}ms ${css}`;
  });

  // Relax Mode leaves just the share button.
  const relaxed = $derived(gameStore.settings.relaxedMode);

  // Wins saved before ratings existed have no `stars`, so work it out from moves.
  const rating = $derived(
    gameStore.puzzleState.stars ?? starRating(gameStore.puzzleState.moves, gameStore.puzzleState.par, gameStore.puzzleState.hints, gameStore.puzzleState.difficulty),
  );

  // Puzzles saved before hint tracking have no `hints` field.
  const hints = $derived(gameStore.puzzleState.hints ?? 0);

  // Finished puzzles keep their final elapsedMs.
  const time = $derived(formatDuration(gameStore.puzzleState.elapsedMs ?? 0));

  const stats = $derived([
    { label: "Time", icon: clockIcon, value: time, w: 14, h: 14 },
    { label: "Moves", icon: movesIcon, value: gameStore.puzzleState.moves, w: 14, h: 14 },
    { label: "Hints", icon: hintIcon, value: hints, w: 14, h: 14 },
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
    const { isRandom } = gameStore; // random levels don't give away their date
    const title = `Chromatic ${isRandom ? "Random Level" : formatDay(day, { month: "long", day: "numeric" })}`;
    const file = new File([await gradientImage()], `chromatic-${isRandom ? "random-level" : day}.png`, { type: "image/png" });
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

<section class="eog" transition:recede>
  <div class="result" class:relaxed>
    {#if !relaxed}
      <div
        class="stars"
        class:justWon
        role="img"
        aria-label="{rating} out of {STARS} stars"
        style:--star={`url("${starIcon}")`}
        style:--pop={pop}
        style:--startScale={anim.starsIn.startScale}
      >
        {#each { length: STARS }, i}
          <span class="star" class:filled={i < rating} style:--delay="{anim.starsIn.delay + i * anim.starsIn.stagger}s"></span>
        {/each}
      </div>
    {/if}
    <div class="share">
      <RoundBtn variant="outline" label="Share" icon={{ src: shareIcon, width: 16.2, height: 18.6 }} onclick={share} />
    </div>
  </div>

  {#if !relaxed}
    <dl class="stats">
      {#each stats as stat (stat.label)}
        <div class="stat">
          <dt><span class="icon"><img src={stat.icon} alt="" width={stat.w} height={stat.h} /></span>{stat.label}</dt>
          <dd>{stat.value}</dd>
        </div>
      {/each}
    </dl>
  {/if}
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

    &.relaxed .share {
      grid-column: 2;
    }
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
    background-color: var(--star-empty);

    &.filled {
      background-color: var(--star-filled);
    }
  }

  .justWon .star.filled {
    animation: pop var(--pop) var(--delay) backwards;
  }

  @keyframes pop {
    from {
      opacity: 0;
      transform: scale(var(--startScale));
    }
  }

  /* Only fade */
  @media (prefers-reduced-motion: reduce) {
    .stars {
      --startScale: 1 !important;
    }
  }

  .share {
    justify-self: end;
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

  /* Match the label next to it, as the day list's clock does. */
  @media (prefers-color-scheme: dark) {
    .icon {
      filter: brightness(1.92);
    }
  }

  dd {
    margin: 0;
    font-size: var(--font-xl);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: var(--text-color-primary);
  }
</style>
