<script>
  import Dialog from "./Dialog.svelte";
  import HelpContent from "./HelpContent.svelte";
  import PillBtn from "../buttons/PillBtn.svelte";

  let { onclose } = $props();

  let dialog;

  export const open = () => dialog.open();
</script>

<Dialog bind:this={dialog} label="How to play" {onclose}>
  <div class="content">
    <HelpContent />
  </div>
  <PillBtn label="Got it" width="100%" onclick={() => dialog.close()} />
</Dialog>

<style>
  .content :global(p) {
    margin-bottom: 0.5rem;
  }
</style>
