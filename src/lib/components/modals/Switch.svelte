<script>
  // A labeled on/off row, with an optional line of text under the label.
  // `onchange` gets the new value.
  let { label, description, checked, onchange } = $props();

  const id = $props.id();
</script>

<label>
  <span class="copy">
    <span id="{id}-label">{label}</span>
    {#if description}
      <span class="description" id="{id}-description">{description}</span>
    {/if}
  </span>
  <input
    type="checkbox"
    role="switch"
    aria-labelledby="{id}-label"
    aria-describedby={description ? `${id}-description` : undefined}
    {checked}
    onchange={(e) => onchange(e.currentTarget.checked)}
  />
</label>

<style>
  label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 48px;
    padding-block: 8px;
    line-height: 1.4;
    color: var(--text-color-primary);
    cursor: pointer;
  }

  .copy {
    display: flex;
    flex-direction: column;
    gap: 4px;

    span {
      display: block;
      text-box-trim: none;
    }
  }

  .description {
    font-size: var(--font-sm);
    color: var(--text-color-secondary);
  }

  /* The handle is small and grey when off, and grows as it slides across. */
  input {
    appearance: none;
    position: relative;
    flex-shrink: 0;
    width: 52px;
    height: 32px;
    margin: 0;
    border: 2px solid var(--switch-off);
    border-radius: 16px;
    background: var(--surface-tile);
    cursor: pointer;
    transition: background-color var(--fast) ease, border-color var(--fast) ease;

    &::before {
      content: "";
      position: absolute;
      top: 2px;
      left: 2px;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: var(--switch-off);
      transform: scale(0.6667);
      transition: transform var(--fast) ease, background-color var(--fast) ease, box-shadow var(--fast) ease;
    }
    &:checked {
      border-color: var(--switch-on);
      background: var(--switch-on);

      &::before {
        background: white;
        transform: translateX(20px);
      }
    }
    &:focus-visible {
      outline: 2px solid var(--text-color-primary);
      outline-offset: 2px;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    label:hover input::before {
      box-shadow: 0 0 0 8px rgb(from var(--switch-off) r g b / 0.16);
    }
    label:hover input:checked::before {
      box-shadow: 0 0 0 8px rgb(from var(--switch-on) r g b / 0.16);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    input::before {
      transition: none;
    }
  }
</style>
