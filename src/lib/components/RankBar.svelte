<script>
  import { anim } from "$lib/animations.svelte.js";
  import { curve } from "$lib/utils/curves.js";
  import starIcon from "$lib/assets/icons/star-rank.svg";

  // The stars still up for grabs. A lost one shrinks away, leaving a small grey
  // square that was behind it all along.
  let { stars, max = 5 } = $props();

  const timing = $derived.by(() => {
    const { ms, css } = curve(anim.starLost.curve);
    return `${ms}ms ${css}`;
  });
</script>

<div
  class="rankBar"
  role="img"
  aria-label="{stars} of {max} stars left"
  style:--star={`url("${starIcon}")`}
  style:--timing={timing}
  style:--turn="{anim.starLost.turn}deg"
>
  {#each { length: max }, i}
    <span class="rank" class:lost={i >= stars}><span class="star"></span></span>
  {/each}
</div>

<style>
  .rankBar {
    display: flex;
    gap: 3px;
    padding-inline: 2px;
  }

  .rank {
    position: relative;
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;

    &::before {
      content: "";
      position: absolute;
      top: 6.5px;
      left: 7px;
      width: 10px;
      height: 10px;
      border-radius: 3px;
      background: var(--surface-control);
    }
  }

  .star {
    position: absolute;
    top: 1.15px;
    left: 1.61px;
    width: 20.78px;
    height: 19.91px;
    mask: var(--star) center / 100% 100% no-repeat;
    background: var(--star-inplay);
    transition: transform var(--timing);
  }

  .lost .star {
    transform: rotate(var(--turn)) scale(0);
  }

  @media (prefers-reduced-motion: reduce) {
    .star {
      transition: opacity 200ms ease;
    }
    .lost .star {
      transform: none;
      opacity: 0;
    }
  }
</style>
