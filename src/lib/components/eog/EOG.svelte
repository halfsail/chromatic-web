<script>
  import { gameStore } from "$lib/state/GameStore.svelte";
  import { starRating } from "$lib/utils/puzzle.js";
  import { recede } from "$lib/utils/transitions.js";
  import { shareText, statLine } from "$lib/utils/shareText.js";
  import { anim } from "$lib/animations.svelte.js";
  import { curve } from "$lib/utils/curves.js";
  import PillBtn from "../buttons/PillBtn.svelte";
  import RoundBtn from "../buttons/RoundBtn.svelte";
  import ShareDialog from "../modals/ShareDialog.svelte";
  import starIcon from "$lib/assets/icons/star.svg";
  import replayIcon from "$lib/assets/icons/replay.svg";
  import shareIcon from "$lib/assets/icons/share.svg";

  const STARS = 5;
  const WIN_WORDS = [
    "Amazing",
    "Incredible",
    "Fantastic",
    "Brilliant",
    "Spectacular",
    "Outstanding",
    "Marvelous",
    "Phenomenal",
    "Stupendous",
    "Remarkable",
  ];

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

  // Relax Mode swaps the stars and stats for a kind word.
  const relaxed = $derived(gameStore.settings.relaxedMode);

  // Wins saved before ratings existed have no `stars`, so work it out from moves.
  const rating = $derived(
    gameStore.puzzleState.stars ?? starRating(gameStore.puzzleState.moves, gameStore.puzzleState.par, gameStore.puzzleState.hints, gameStore.puzzleState.difficulty),
  );

  const result = $derived({
    stars: rating,
    moves: gameStore.puzzleState.moves,
    elapsedMs: gameStore.puzzleState.elapsedMs ?? 0, // final once the puzzle is finished
  });

  // What to play next: today's puzzle until it's solved, then random levels. A win
  // takes a moment to reach the history, so check the puzzle on screen as well.
  const todaySolved = $derived(gameStore.selectedDay === gameStore.today || gameStore.wins.has(gameStore.today));
  const next = $derived(
    todaySolved
      ? { label: "Play Random Level", play: () => gameStore.openRandomLevel({ started: true }) }
      : { label: "Play today’s puzzle", play: () => gameStore.selectDay(gameStore.today, { started: true }) },
  );

  // Different for each day and each win, but the same whenever that win is looked at.
  const winWord = $derived.by(() => {
    const dayNumber = Date.parse(gameStore.selectedDay) / 86_400_000;
    return WIN_WORDS[(dayNumber + (gameStore.puzzleState.completedAt ?? 0)) % WIN_WORDS.length];
  });

  let shareDialog;
  const text = $derived(shareText({ day: gameStore.isRandom ? null : gameStore.selectedDay, result: relaxed ? null : result }));
</script>

<section class="eog" transition:recede>
  {#if relaxed}
    <h2
      class:justWon
      style:--pop={timing(anim.starsIn.curve)}
      style:--delay="{anim.starsIn.delay}s"
      style:--startScale={anim.starsIn.startScale}
    >
      {winWord}
    </h2>
  {:else}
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
    <p>{statLine(result)}</p>
  {/if}

  <div class="actions">
    <RoundBtn label="Replay" icon={{ src: replayIcon }} onclick={() => gameStore.retryLevel()} />
    <!-- Narrower on the smallest phones, so the row stays on screen. -->
    <PillBtn
      label={next.label}
      width="min(200px, 100vw - 156px)"
      height="48px"
      fontSize="var(--font-md)"
      hoverRadius="var(--rad-md)"
      onclick={next.play}
    />
    <RoundBtn label="Share" icon={{ src: shareIcon, width: 20, height: 20 }} onclick={() => shareDialog.open()} />
  </div>
</section>

<ShareDialog bind:this={shareDialog} {text} />

<style>
  .eog {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
  }

  .stars {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 32px;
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

  h2.justWon,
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
    h2,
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

  h2 {
    margin: 0;
    font-size: var(--font-2xl);
    font-weight: 600;
    line-height: 32px;
    letter-spacing: normal;
    text-box-trim: none;
  }

  p {
    margin: 0;
    font-size: var(--font-sm);
    font-weight: 500;
    line-height: 17px;
    text-box-trim: none;
    font-variant-numeric: tabular-nums;
    color: var(--text-color-secondary);
  }

  .actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }
</style>
