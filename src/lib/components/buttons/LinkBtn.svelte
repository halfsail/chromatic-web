<script>
  let {
    onclick,
    label,
    //...rest           // Catch-all for things like disabled, aria-label, etc.
  } = $props();
</script>

<button {onclick} aria-label={label}>{label}</button>

<style>
  button {
      all: unset;
      cursor: pointer;
      font-size: var(--font-sm);
      font-weight: 500;
      color: var(--text-color-primary);
      border-bottom: 1px solid transparent;
      transition: text-decoration-color 150ms ease;
      text-decoration: underline;
      text-underline-offset: 3px;
      text-decoration-thickness: 2px;
      text-decoration-color: var(--edge-link);

      &:active {
          text-underline-offset: 1px;
      }
      &:focus-visible {
          outline: 2px solid var(--text-color-primary);
          outline-offset: 4px;
      }
  }

  @media (hover: hover) and (pointer: fine) {
      button:hover {
          text-decoration-color: var(--text-color-primary);
      }
  }
</style>
