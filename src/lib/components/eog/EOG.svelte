<script>
  import { gameStore } from "$lib/state/GameStore.svelte";
  import { starRating } from "$lib/utils/puzzle.js";
  import clockIcon from "$lib/assets/icons/clock.svg";
  import movesIcon from "$lib/assets/icons/moves.svg";
  import hintIcon from "$lib/assets/icons/hint-small.svg";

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

  // Save the solved gradient as an image: paint one pixel per tile, then let
  // the browser's smoothing blend them as it scales up.
  function downloadGradient() {
    const { cols, rows, palette, puzzleId } = gameStore.puzzleState;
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

    out.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `chromatic-${puzzleId.slice(0, 10)}.png`;
      a.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  }
</script>

<section class="eog">
  <div class="starRow" role="img" aria-label="{rating} out of 5 stars">
    {#each Array(rating) as _}
      <svg class="star" width="34" height="32" viewBox="0 0 34 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M14.6446 1.04315C15.5979 -0.347825 17.6507 -0.347824 18.604 1.04315L22.9131 7.33069C23.2252 7.78604 23.6847 8.11989 24.2142 8.27598L31.5256 10.4312C33.1431 10.9081 33.7774 12.8604 32.7491 14.1968L28.1009 20.238C27.7643 20.6755 27.5888 21.2157 27.604 21.7675L27.8135 29.3871C27.8599 31.0728 26.1991 32.2794 24.6103 31.7144L17.4284 29.1605C16.9083 28.9755 16.3403 28.9755 15.8202 29.1605L8.63832 31.7144C7.0495 32.2794 5.38876 31.0728 5.43512 29.3871L5.64468 21.7675C5.65986 21.2157 5.48434 20.6755 5.14771 20.238L0.499502 14.1968C-0.528808 12.8604 0.10554 10.908 1.72302 10.4312L9.03442 8.27598C9.56392 8.11989 10.0234 7.78604 10.3355 7.33069L14.6446 1.04315Z" />
      </svg>
    {/each}
  </div>

  <div class="stats">
    {#each stats as stat (stat.label)}
      <div class="stat">
        <div class="statLabel">
          <span class="statIcon"><img src={stat.icon} alt="" width={stat.w} height={stat.h} /></span>
          <span>{stat.label}</span>
        </div>
        <p class="statValue">{stat.value}</p>
      </div>
    {/each}
  </div>

  <div class="links">
    <button onclick={() => gameStore.playRandomLevel()}>Play Random Level</button>
    <!-- Archive opens in the menu state, which isn't built yet. -->
    <button>Archive</button>
    <button onclick={downloadGradient}>Download</button>
  </div>
</section>

<style>
  .eog {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--boardGaps);
    flex-shrink: 0;
  }

  .starRow {
    display: flex;
    justify-content: center;
    gap: 1rem;
    height: 38.4px;
    align-items: center;
  }

  .star {
    width: 34px;
    height: 32px;

    path {
      fill: #4bc689;
    }
  }

  .stats {
    display: flex;
    gap: 46px;
    width: 100%;
    max-width: 321px;
    padding: 0.5rem 1.5rem;
  }

  .stat {
    flex: 1 1 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4.8px;
  }

  .statLabel {
    display: flex;
    align-items: center;
    gap: 3px;
    font-size: var(--font-md);
    font-weight: 500;
    line-height: normal;
    color: var(--text-color-secondary);
  }

  .statIcon {
    display: grid;
    place-items: center;
    width: 14px;
    height: 14px;

    img {
      display: block;
    }
  }

  .statValue {
    font-size: var(--font-xl);
    font-weight: 700;
    line-height: normal;
    color: var(--text-color-primary);
  }

  .links {
    display: flex;
    justify-content: center;
    gap: 2rem;
    opacity: 0.8;
    white-space: nowrap;

    button {
      all: unset;
      cursor: pointer;
      font-size: var(--font-sm);
      font-weight: 500;
      line-height: normal;
      color: var(--text-color-primary);
      transition: opacity var(--fast) ease;

      &:active {
        opacity: 0.6;
      }
      &:focus-visible {
        outline: 2px solid var(--text-color-primary);
        outline-offset: 2px;
      }
    }
  }

  @media (hover: hover) {
    .links button:hover {
      text-decoration: underline;
      text-underline-offset: 3px;
    }
  }
</style>
