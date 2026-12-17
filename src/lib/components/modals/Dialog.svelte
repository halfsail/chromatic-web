<script>
  // The box the other dialogs share. Tapping outside it or pressing Escape closes it.
  let { label, children, onclose } = $props();

  let dialog;

  export function open() {
    dialog.showModal();
    // Start at the top, not on the first button, which can be below long text.
    dialog.focus();
    dialog.scrollTop = 0;
  }
  export const close = () => dialog.close();
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<dialog bind:this={dialog} tabindex="-1" aria-label={label} {onclose} onclick={(e) => e.target === dialog && dialog.close()}>
  <div class="body">
    {@render children()}
  </div>
</dialog>

<style>
  dialog {
    border: none;
    padding: 0;
    width: min(90vw, 420px);
    max-height: 85dvh;
    border-radius: var(--rad-lg);
    background: var(--surface-raised);
    color: var(--text-color-primary);
    box-shadow: var(--elevation-5);
    outline: none;

    &::backdrop {
      background: var(--surface-backdrop);
    }
  }

  .body {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding: 1.5rem;
  }
</style>
