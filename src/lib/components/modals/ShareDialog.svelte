<script>
  import Dialog from "./Dialog.svelte";
  import Button from "../buttons/Button.svelte";
  import PillBtn from "../buttons/PillBtn.svelte";

  // Shows exactly what will be shared. Nothing is copied or sent until the
  // player picks one of the buttons.
  let { text } = $props();

  let dialog;
  let status = $state("idle"); // "idle" | "copied" | "failed"
  let canShare = $state(false);
  let reset;

  export function open() {
    clearTimeout(reset);
    status = "idle";
    canShare = typeof navigator.share === "function";
    dialog.open();
  }

  async function copy() {
    clearTimeout(reset);
    try {
      await navigator.clipboard.writeText(text);
      status = "copied";
      reset = setTimeout(() => (status = "idle"), 2000);
    } catch {
      status = "failed"; // blocked, or the page isn't on https
    }
  }

  // The device's own share sheet.
  async function share() {
    try {
      await navigator.share({ text });
      dialog.close();
    } catch {
      // Closed without sharing: stay here, where Copy still works.
    }
  }
</script>

<Dialog bind:this={dialog} label="Share your result" width="340px" gap="24px" onclose={() => clearTimeout(reset)}>
  <h2>Share</h2>
  <p class="preview">{text}</p>
  <div class="actions">
    <PillBtn label={status === "copied" ? "Copied" : "Copy"} width="100%" onclick={copy} />
    {#if canShare}
      <Button width="100%" height="56px" hoverRadius="var(--rad-lg)" onclick={share}>
        <span class="more">More options</span>
      </Button>
    {/if}
    <p class="status" class:failed={status === "failed"} role="status">
      {#if status === "copied"}Copied{:else if status === "failed"}Couldn't copy. Select the text above instead.{/if}
    </p>
  </div>
</Dialog>

<style>
  h2 {
    margin: 0;
    font-family: inherit;
    font-size: var(--font-xl);
    font-weight: 450;
    line-height: 28px;
    letter-spacing: normal;
    text-box-trim: none;
  }

  .preview {
    padding: 1rem;
    border-radius: 8px;
    background: var(--surface-tile);
    color: var(--text-color-primary);
    font-size: var(--font-sm); /* keeps the link on one line */
    line-height: 22px;
    white-space: pre-line;
    overflow-wrap: anywhere;
    text-box-trim: none;
    user-select: text; /* so it can be copied by hand */
    -webkit-user-select: text;
  }

  .actions {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .more {
    font-size: var(--font-lg);
    font-weight: 500;
    line-height: 28px;
    text-box: trim-both cap alphabetic; /* as in PillBtn */
  }

  /* Read out by screen readers. Only shown if copying fails, as the button
     itself says when it worked. */
  .status {
    font-size: var(--font-sm);
    text-align: center;

    &:not(.failed) {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
  }
</style>
