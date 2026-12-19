<script>
  import chroma from "chroma-js";
  import lockIcon from "$lib/assets/icons/lock.svg";
  import starIcon from "$lib/assets/icons/star.svg";
  import hintIcon from "$lib/assets/icons/hint.svg";
  import Icon from "../Icon.svelte";

  // A small puzzle, scrambled and solved, blended from its four corners in the
  // same colors as the boards in the settings menu.
  const COLS = 4;
  const ROWS = 5;
  const [topLeft, topRight, bottomLeft, bottomRight] = ["#f2ffac", "#ff435d", "#00c2cc", "#10275e"];
  const solved = Array.from({ length: COLS * ROWS }, (_, i) => {
    const x = (i % COLS) / (COLS - 1);
    const y = Math.floor(i / COLS) / (ROWS - 1);
    return chroma.mix(chroma.mix(topLeft, topRight, x), chroma.mix(bottomLeft, bottomRight, x), y).hex();
  });
  // The corners are already in place.
  const order = [0, 14, 9, 3, 11, 17, 4, 13, 18, 2, 15, 6, 5, 10, 1, 8, 16, 7, 12, 19];
  const scrambled = order.map((i) => solved[i]);
</script>

{#snippet board(colors)}
  <span class="preview">
    <span class="board" style:--cols={COLS}>
      {#each colors as color}
        <span style:background={color}></span>
      {/each}
    </span>
  </span>
{/snippet}

<div class="help" style:--lock={`url("${lockIcon}")`} style:--star={`url("${starIcon}")`}>
  <div class="goal">
    <div class="boards" aria-hidden="true">
      {@render board(scrambled)}
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 10h12M11 5l5 5-5 5" />
      </svg>
      {@render board(solved)}
    </div>
    <p>Swap tiles until every color blends into the next.</p>
  </div>

  <ul>
    <li>
      <span class="badge swap" style:--from={bottomLeft} style:--to={topRight}></span>
      <div>
        <h3>Swap</h3>
        <p>Tap two tiles, or drag one onto another.</p>
      </div>
    </li>
    <li>
      <span class="badge"><span class="lock"></span></span>
      <div>
        <h3>Locked tiles</h3>
        <p>These are in the right place. Tiles lock when you get them right.</p>
      </div>
    </li>
    <li>
      <span class="badge"><span class="star"></span></span>
      <div>
        <h3>Stars</h3>
        <p>The fewer swaps you make, the more stars you earn.</p>
      </div>
    </li>
    <li>
      <span class="badge"><Icon src={hintIcon} width={20} height={20} /></span>
      <div>
        <h3>Hints</h3>
        <p>A hint places a tile for you. The first costs a star. After that, each counts as two swaps.</p>
      </div>
    </li>
  </ul>

  <hr />

  <section>
    <h3 class="heading">Tips</h3>
    <ul class="tips">
      <li>Start beside a locked tile and look for the closest shade.</li>
      <li>Solve the edges first, then work inward.</li>
      <li>Stuck? Squint to see the overall flow of color.</li>
    </ul>
  </section>
</div>

<style>
  .help {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  h3,
  p,
  li {
    margin: 0;
    text-box-trim: none;
  }

  h3 {
    font-family: inherit;
    font-size: var(--font-md);
    font-weight: 400;
    line-height: 22px;
    letter-spacing: normal;
  }

  p,
  .tips {
    font-size: var(--font-sm);
    line-height: 20px;
    color: var(--text-color-secondary);
    text-wrap: pretty;
  }

  ul {
    display: flex;
    flex-direction: column;
    gap: 20px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  /* Scrambled → solved */
  .goal {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 20px 16px 16px;
    border-radius: 8px;
    background: var(--surface-tile);
    text-align: center;

    p {
      text-wrap: balance;
    }
  }

  .boards {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
    color: var(--text-color-secondary);
  }

  .preview {
    width: 72px;
    padding: 4px;
    border-radius: 8px;
    background: var(--surface-control);
  }

  .board {
    display: grid;
    grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
    aspect-ratio: 56 / 75;
    border-radius: 4px;
    overflow: hidden;
  }

  /* Rules */
  li:has(.badge) {
    display: flex;
    align-items: flex-start;
    gap: 14px;
  }

  .badge {
    position: relative;
    display: grid;
    place-items: center;
    flex-shrink: 0;
    width: 44px;
    height: 44px;
    border-radius: 10px;
    background: var(--surface-control);
  }

  /* Two tiles, one over the other */
  .swap::before,
  .swap::after {
    content: "";
    position: absolute;
    width: 16px;
    height: 20px;
    border-radius: 4px;
  }
  .swap::before {
    translate: -5px -3px;
    background: var(--from);
  }
  .swap::after {
    translate: 5px 3px;
    background: var(--to);
    box-shadow: 0 0 0 2px var(--surface-control);
  }

  .lock {
    width: 18.5px;
    height: 16px;
    mask: var(--lock) center / contain no-repeat;
    background: var(--text-color-primary);
  }

  .star {
    width: 22px;
    height: 21px;
    mask: var(--star) center / contain no-repeat;
    background: var(--star-filled);
  }

  hr {
    width: 200px;
    height: 2px;
    margin: -1px auto;
    border: none;
    border-radius: 1px;
    background: var(--surface-tile);
  }

  .heading {
    margin-bottom: 8px;
  }

  .tips {
    gap: 8px;
  }
</style>
