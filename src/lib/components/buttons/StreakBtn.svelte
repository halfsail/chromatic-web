<script>
  import Button from "./Button.svelte";
  import Icon from "../Icon.svelte";
  import laurelIcon from "$lib/assets/icons/laurel_icon.svg";

  let { streak, ...rest } = $props();
</script>

<Button hoverRadius="20px" aria-label="{streak} day streak, see stats" {...rest}>
  <span class="content">
    <Icon src={laurelIcon} />
    {streak}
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
</style>
