<script>
  // The box the other dialogs share. Tapping outside it or pressing Escape closes it.
  // Long ones scroll as a whole. With `maxHeight`, the box stops there instead and
  // something inside is expected to scroll (see HelpDialog).
  let { label, children, onclose, width = "420px", gap = "1rem", maxHeight } = $props();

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
<dialog
  bind:this={dialog}
  tabindex="-1"
  aria-label={label}
  style:--width={width}
  style:--gap={gap}
  style:--maxHeight={maxHeight}
  {onclose}
  onclick={(e) => e.target === dialog && dialog.close()}
>
  <div class="body" class:capped={maxHeight}>
    {@render children()}
  </div>
</dialog>

<style>
  dialog {
    border: none;
    padding: 0;
    width: min(90vw, var(--width));
    max-height: min(85dvh, var(--maxHeight, 85dvh));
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
    gap: var(--gap);
    padding: 1.5rem;

    &.capped {
      max-height: inherit;
    }
  }
</style>
