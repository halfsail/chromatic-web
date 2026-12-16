<script>
  import HelpContent from "./HelpContent.svelte";

  let dialog;

  export const open = () => dialog.showModal();
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<dialog bind:this={dialog} class="help" onclick={(e) => e.target === dialog && dialog.close()}>
  <div class="helpBody">
    <HelpContent />
    <button class="close" onclick={() => dialog.close()}>Got it</button>
  </div>
</dialog>

<style>
  .help {
    border: none;
    padding: 0;
    width: min(90vw, 420px);
    max-height: 85dvh;
    border-radius: var(--rad-lg);
    background: var(--surface-raised);
    color: var(--text-color-primary);
    box-shadow: var(--elevation-5);

    &::backdrop {
      background: rgb(0 0 0 / 0.35);
    }
  }

  .helpBody {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding: 1.5rem;

    :global(p) {
      margin-bottom: 0.5rem;
    }
  }

  .close {
    all: unset;
    align-self: stretch;
    text-align: center;
    padding: 0.875rem;
    border-radius: 68px;
    background: light-dark(var(--grey-9), var(--grey-1));
    color: light-dark(var(--grey-0), var(--grey-9));
    font-weight: 600;
    cursor: pointer;
  }
</style>
