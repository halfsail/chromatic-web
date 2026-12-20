<script>
  import { gameStore } from "$lib/state/GameStore.svelte";
  import { starRating } from "$lib/utils/puzzle.js";
  import { formatDuration } from "$lib/utils/days.js";
  import { recede } from "$lib/utils/transitions.js";
  import { shareText } from "$lib/utils/shareText.js";
  import { anim } from "$lib/animations.svelte.js";
  import { curve } from "$lib/utils/curves.js";
  import RoundBtn from "../buttons/RoundBtn.svelte";
  import ShareDialog from "../modals/ShareDialog.svelte";
  import starIcon from "$lib/assets/icons/star.svg";
  import clockIcon from "$lib/assets/icons/clock.svg";
  import movesIcon from "$lib/assets/icons/moves.svg";
  import hintIcon from "$lib/assets/icons/wand-small.svg";
  import replayIcon from "$lib/assets/icons/replay.svg";
  import shareIcon from "$lib/assets/icons/share.svg";

  const STARS = 5;

  // The stars pop in right after a win; coming back to a won day is quiet.
  const openedOn = gameStore.puzzleState.puzzleId;
  let justWon = $state(Date.now() - (gameStore.puzzleState.completedAt ?? 0) < 1000);
  // This stays up while browsing solved days. From the second one on, the stars
  // that differ change over instead (see .star).
  $effect.pre(() => {
    if (gameStore.puzzleState.puzzleId !== openedOn) justWon = false;
  });

  const timing = (transition) => {
    const { ms, css } = curve(transition);
    return `${ms}ms ${css}`;
  };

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

  let shareDialog;
  const text = $derived(
    shareText({
      day: gameStore.isRandom ? null : gameStore.selectedDay,
      result: relaxed ? null : { stars: rating, moves: gameStore.puzzleState.moves, elapsedMs: gameStore.puzzleState.elapsedMs ?? 0 },
    }),
  );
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
        style:--pop={timing(anim.starsIn.curve)}
        style:--startScale={anim.starsIn.startScale}
        style:--gain={timing(anim.starsChange.gain)}
        style:--lose={timing(anim.starsChange.lose)}
        style:--turn="{anim.starsChange.turn}deg"
      >
        {#each { length: STARS }, i}
          <span class="rank">
            <span
              class="star"
              class:lost={i >= rating}
              style:--delay="{anim.starsIn.delay + i * anim.starsIn.stagger}s"
              style:--gainDelay="{i * anim.starsChange.stagger}s"
              style:--loseDelay="{(STARS - 1 - i) * anim.starsChange.stagger}s"
            ></span>
          </span>
        {/each}
      </div>
    {/if}
    <RoundBtn label="Share" icon={{ src: shareIcon, width: 20, height: 20 }} onclick={() => shareDialog.open()} />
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

<ShareDialog bind:this={shareDialog} {text} />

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
    transition: transform var(--gain) var(--gainDelay);

    &.lost {
      transform: rotate(var(--turn)) scale(0);
      transition: transform var(--lose) var(--loseDelay);
    }
  }

  .justWon .star:not(.lost) {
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
    .star,
    .star.lost {
      transform: none;
      transition: opacity 200ms ease;
    }
    .star.lost {
      opacity: 0;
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
