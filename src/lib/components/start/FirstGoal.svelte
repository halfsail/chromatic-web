<script>
  import LinkBtn from "../buttons/LinkBtn.svelte";
  import HelpDialog from "../modals/HelpDialog.svelte";

  let help;
</script>

<!-- Shown to a first-time player until their first swap, when the normal game
     controls take its place. Same height as those, so the board doesn't move. -->
<section class="goal">
  <div class="copy">
    <h2>Swap tiles to finish the gradient</h2>
    <p>Drag one onto another to begin</p>
  </div>
  <LinkBtn label="How To Play" onclick={() => help.open()} />
</section>

<HelpDialog bind:this={help} />

<style>
  .goal {
    height: 88px; /* GameControls: 56px button + 2 × 1rem */
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    flex-shrink: 0;
    text-align: center;
  }

  .copy {
    display: flex;
    flex-direction: column;
    gap: 6px;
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
