<script>
  import Button from "./Button.svelte";

  // The main action on a screen. Takes Button's props too.
  let { label, width = "200px", ...rest } = $props();
</script>

<Button variant="solid" {width} height="56px" hoverRadius="var(--rad-lg)" {...rest}>
  <span>{label}</span>
</Button>

<style>
  span {
    padding-inline: 1.5rem; /* for a width set by the label */
    font-size: var(--font-lg);
    font-weight: 500;
    line-height: 28px;
    text-box: trim-both cap alphabetic; /* centers the capitals; Firefox sets them low otherwise */
  }
</style>
