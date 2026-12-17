<script>
  import Button from "./Button.svelte";
  import Icon from "../Icon.svelte";

  // An icon on its own. `icon` is { src, width, height }, sized 24 × 24 by default.
  // Takes Button's props too: `width` and `height` make it bigger or a pill.
  let { icon, label, width = "48px", ...rest } = $props();
</script>

<Button {width} aria-label={label} {...rest}>
  <Icon {...icon} />
</Button>
