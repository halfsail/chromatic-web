<script>
  import { gameStore } from "$lib/state/GameStore.svelte";
  import { starRating } from "$lib/utils/puzzle.js";
  import { formatDay, formatDuration } from "$lib/utils/days.js";
  import { recede } from "$lib/utils/transitions.js";
  import { drawGradient } from "$lib/utils/gradient.js";
  import { anim } from "$lib/animations.svelte.js";
  import { curve } from "$lib/utils/curves.js";
  import RoundBtn from "../buttons/RoundBtn.svelte";
  import starIcon from "$lib/assets/icons/star.svg";
  import clockIcon from "$lib/assets/icons/clock.svg";
  import movesIcon from "$lib/assets/icons/moves.svg";
  import hintIcon from "$lib/assets/icons/wand-small.svg";
  import replayIcon from "$lib/assets/icons/replay.svg";
  import shareIcon from "$lib/assets/icons/share.svg";

  const STARS = 5;

  // The stars pop in right after a win; coming back to a won day is quiet.
  const justWon = Date.now() - (gameStore.puzzleState.completedAt ?? 0) < 1000;
  const pop = $derived.by(() => {
    const { ms, css } = curve(anim.starsIn.curve);
    return `${ms}ms ${css}`;
  });

  // Relax Mode leaves just the buttons.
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

  function gradientImage() {
    const canvas = document.createElement("canvas");
    drawGradient(canvas, gameStore.puzzleState, 1080);
    return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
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
    <RoundBtn label="Replay" icon={{ src: replayIcon }} onclick={() => gameStore.retryLevel()} />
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
          <span class="rank">
            {#if i < rating}
              <span class="star" style:--delay="{anim.starsIn.delay + i * anim.starsIn.stagger}s"></span>
            {/if}
          </span>
        {/each}
      </div>
    {/if}
    <RoundBtn label="Share" icon={{ src: shareIcon, width: 20, height: 20 }} onclick={share} />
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

  /* The stars sit in the middle, with a button at either end. */
  .result {
    width: 100%;
    max-width: 320px;
    display: flex;
    align-items: center;
    justify-content: space-between;

    &.relaxed {
      justify-content: center;
      gap: 24px;
    }
  }

  .stars {
    display: flex;
    gap: 8px;
  }

  /* A small grey square sits behind each star, as in the countdown while playing
     (see RankBar), and shows where one wasn't earned. */
  .rank {
    position: relative;
    display: grid;
    place-items: center;
    width: 29px;
    height: 28px;

    &::before {
      content: "";
      position: absolute;
      width: 14px;
      height: 14px;
      border-radius: 4px;
      background: var(--star-empty);
    }
  }

  .star {
    position: relative;
    width: 100%;
    height: 100%;
    mask: var(--star) center / contain no-repeat;
    background-color: var(--star-filled);
  }

  .justWon .star {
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
