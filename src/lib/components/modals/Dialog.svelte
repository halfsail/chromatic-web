<script>
  import { anim } from "$lib/animations.svelte.js";
  import { curve } from "$lib/utils/curves.js";

  // The box the other dialogs share. Tapping outside it or pressing Escape closes it.
  // Long ones scroll as a whole. With `maxHeight`, the box stops there instead and
  // something inside is expected to scroll (see HelpDialog).
  let { label, children, onclose, width = "420px", gap = "1rem", maxHeight } = $props();

  let dialog;

  const timing = (transition) => {
    const { ms, css } = curve(transition);
    return `${ms}ms ${css}`;
  };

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
  style:--enter={timing(anim.dialog.enter)}
  style:--leave={timing(anim.dialog.leave)}
  style:--startScale={anim.dialog.scale}
  style:--rise="{anim.dialog.rise}px"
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
    box-shadow: 0 0 0 1px var(--edge-dialog);
    outline: none;
  }

  dialog::backdrop {
    background: var(--surface-backdrop);
    -webkit-backdrop-filter: blur(16px) saturate(1.5);
    backdrop-filter: blur(16px) saturate(1.5);
  }

  /* Closed, which is also where it opens from. `display` and `overlay` keep it
     on screen, above the page, until it has finished leaving. */
  dialog,
  dialog::backdrop {
    --timing: var(--leave);
    opacity: 0;
    transition:
      opacity var(--timing),
      translate var(--timing),
      scale var(--timing),
      display var(--timing) allow-discrete,
      overlay var(--timing) allow-discrete;
  }

  dialog {
    translate: 0 var(--rise);
    scale: var(--startScale);

    &:not([open]) {
      pointer-events: none; /* taps go to the page while it leaves */
    }
  }

  dialog[open],
  dialog[open]::backdrop {
    --timing: var(--enter);
    opacity: 1;
  }

  dialog[open] {
    translate: 0 0;
    scale: 1;
  }

  @starting-style {
    dialog[open],
    dialog[open]::backdrop {
      opacity: 0;
    }

    dialog[open] {
      translate: 0 var(--rise);
      scale: var(--startScale);
    }
  }

  /* Only fade */
  @media (prefers-reduced-motion: reduce) {
    dialog {
      --rise: 0px !important;
      --startScale: 1 !important;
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
