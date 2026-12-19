<script>
  import Dialog from "./Dialog.svelte";
  import HelpContent from "./HelpContent.svelte";
  import PillBtn from "../buttons/PillBtn.svelte";

  let { onclose } = $props();

  let dialog;
  let scroller;
  let height = $state(0); // 0 while closed

  // Heights of the fades over the text, which shrink to nothing at each end.
  let fadeTop = $state(0);
  let fadeBottom = $state(0);
  function updateFades() {
    const { scrollTop, scrollHeight, clientHeight } = scroller;
    fadeTop = Math.min(Math.max(scrollTop, 0), 32);
    fadeBottom = Math.min(Math.max(scrollHeight - clientHeight - scrollTop, 0), 32);
  }
  $effect(() => {
    if (height) updateFades(); // on opening, and when the window changes size
  });

  export function open() {
    dialog.open();
    scroller.scrollTop = 0;
  }
</script>

<!-- The title and button stay put while the text between them scrolls. -->
<Dialog bind:this={dialog} label="How to play" width="340px" gap="24px" maxHeight="600px" {onclose}>
  <h2>How to play</h2>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (so arrow keys can scroll it) -->
  <div
    class="scroller"
    role="region"
    aria-label="Rules and tips"
    tabindex="0"
    bind:this={scroller}
    bind:clientHeight={height}
    onscroll={updateFades}
    style:--fadeTop="{fadeTop}px"
    style:--fadeBottom="{fadeBottom}px"
  >
    <HelpContent />
  </div>
  <PillBtn label="Got it" width="100%" onclick={() => dialog.close()} />
</Dialog>

<style>
  h2 {
    flex-shrink: 0;
    margin: 0;
    font-family: inherit;
    font-size: var(--font-xl);
    font-weight: 450;
    line-height: 28px;
    letter-spacing: normal;
    text-box-trim: none;
  }

  /* Reaches the dialog's sides, so the scrollbar sits at the edge. */
  .scroller {
    flex: 0 1 auto;
    min-height: 0;
    margin-inline: -1.5rem;
    padding-inline: 1.5rem;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
    scrollbar-color: var(--surface-control-hover) transparent;
    mask: linear-gradient(
      to bottom,
      transparent,
      black var(--fadeTop),
      black calc(100% - var(--fadeBottom)),
      transparent
    );

    &:focus-visible {
      outline: 2px solid var(--text-color-primary);
      outline-offset: -2px;
    }
  }
</style>
