<script>
  import { gameStore } from "$lib/state/GameStore.svelte";
  import { formatDay } from "$lib/utils/days.js";
  import { sink } from "$lib/utils/transitions.js";

  const label = $derived(
    `${gameStore.puzzleState.moves > 0 ? "Continue" : "Play"} ${formatDay(gameStore.selectedDay, { month: "short", day: "numeric" })}`,
  );
</script>

<button transition:sink onclick={() => gameStore.play()}>{label}</button>

<style>
  button {
    all: unset;
    box-sizing: border-box;
    display: grid;
    place-items: center;
    width: 242px;
    height: 64px;
    border: 1px solid light-dark(black, white);
    border-radius: 68px;
    background: linear-gradient(to top, light-dark(#151617, var(--grey-3)), light-dark(#2e3032, var(--grey-0)));
    color: light-dark(white, var(--grey-9));
    font-size: var(--font-xl);
    font-weight: 500;
    line-height: 28px;
    white-space: nowrap;
    cursor: pointer;
    transition: border-radius var(--slow) var(--shoot-ease), transform var(--fast) ease;

    &:active {
      transform: scale(0.96);
    }
    &:focus-visible {
      outline: 2px solid var(--text-color-primary);
      outline-offset: 3px;
    }
  }

  @media (hover: hover) {
    button:hover {
      border-radius: var(--rad-lg);
    }
  }
</style>
