<script>
  // A labeled on/off row. `onchange` gets the new value.
  let { label, checked, onchange } = $props();
</script>

<label>
  {label}
  <input type="checkbox" role="switch" {checked} onchange={(e) => onchange(e.currentTarget.checked)} />
</label>

<style>
  label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 48px;
    font-weight: 500;
    cursor: pointer;
  }

  input {
    appearance: none;
    position: relative;
    flex-shrink: 0;
    width: 48px;
    height: 28px;
    margin: 0;
    border-radius: 14px;
    background: var(--surface-control-hover);
    cursor: pointer;

    &::before {
      content: "";
      position: absolute;
      inset: 3px auto 3px 3px;
      width: 22px;
      border-radius: 50%;
      background: white;
      box-shadow: var(--elevation-1);
      transition: transform var(--fast) ease;
    }
    &:checked {
      background: var(--surface-solid);

      &::before {
        background: var(--on-solid);
        transform: translateX(20px);
      }
    }
    &:focus-visible {
      outline: 2px solid var(--text-color-primary);
      outline-offset: 2px;
    }
  }
</style>
