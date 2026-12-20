<!-- Shown to a first-time player until their first swap, when the normal game
     controls take its place. Same height as those, so the board doesn't move. -->
<section class="goal">
  <h2>Swap tiles to finish the gradient</h2>
  <p>Tap two, or drag one onto another</p>
</section>

<style>
  .goal {
    height: var(--controlsHeight);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
    text-align: center;
  }

  h2 {
    margin: 0;
    font-size: var(--font-xl);
    font-weight: 600;
    line-height: normal;
    letter-spacing: 0;
  }

  p {
    line-height: normal;
  }
</style>
