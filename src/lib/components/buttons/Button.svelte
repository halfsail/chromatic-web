<script>
  // The base for the other buttons: look, press, hover and focus. Anything else,
  // like onclick, disabled or aria-label, is passed on to the <button>.
  let {
    variant = "soft", // "soft" (grey) | "outline" | "solid" (dark)
    width = "auto",
    height = "48px",
    hoverRadius = "var(--rad-md)", // corners go from fully round to this
    children,
    ...rest
  } = $props();
</script>

<button class={variant} style:--width={width} style:--height={height} style:--hoverRadius={hoverRadius} {...rest}>
  {@render children()}
</button>

<style>
  button {
    all: unset;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: var(--width);
    height: var(--height);
    border: 1px solid transparent;
    border-radius: calc(var(--height) / 2);
    color: var(--text-color-primary);
    white-space: nowrap;
    cursor: pointer;
    transition: border-radius var(--slow) var(--shoot-ease), background-color var(--fast) ease, transform var(--fast) ease;
    text-box-trim: both;
    text-box-edge: alphabetic;

    &:active {
      transform: scale(var(--pressScale, 0.92));
    }
    &:focus-visible {
      outline: 2px solid var(--text-color-primary);
      outline-offset: 2px;
    }
    &:disabled {
      opacity: 0.5;
      pointer-events: none;
    }
  }

  .soft {
    border: none;
    background-color: var(--surface-control);
  }

  .outline {
    border-color: var(--edge-control);
  }

  .solid {
    --pressScale: 0.96; /* it's wide, so a little goes a long way */
    border-color: var(--edge-solid);
    background: var(--surface-solid);
    color: var(--on-solid);
  }

  @media (hover: hover) {
    button:hover {
      border-radius: var(--hoverRadius);
    }
    .soft:hover {
      background-color: var(--surface-control-hover);
    }
    .outline:hover {
      background-color: var(--surface-inset);
    }
  }
</style>
