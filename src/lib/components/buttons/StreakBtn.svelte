<script>
  import Button from "./Button.svelte";
  import Icon from "../Icon.svelte";
  import laurelIcon from "$lib/assets/icons/laurel_icon.svg";

  let { streak, ...rest } = $props();
</script>

<Button hoverRadius="20px" aria-label="{streak} day streak, see stats" {...rest}>
  <span class="content">
    <Icon src={laurelIcon} />
    <span class="number">{streak}</span>
  </span>
</Button>

<style>
  .content {
    display: flex;
    align-items: center;
    gap: 8px;
    padding-inline: 14px 16px;
    font-size: var(--font-xl);
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }

  /* Only as tall as the digits, so they center on the icon. Firefox sets them too
     low with the trim from global.css. */
  .number {
    text-box: trim-both cap alphabetic;
  }
</style>
