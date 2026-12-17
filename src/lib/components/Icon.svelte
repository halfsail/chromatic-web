<script>
  // A single-color icon, black in light mode and white in dark mode.
  let { src, width = 24, height = 24 } = $props();
</script>

<img {src} alt="" {width} {height} />

<style>
  img {
    display: block;
    flex-shrink: 0;
  }

  @media (prefers-color-scheme: dark) {
    img {
      filter: brightness(0) invert(1);
    }
  }
</style>
