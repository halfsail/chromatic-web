<script>
  import { gameStore } from "$lib/state/GameStore.svelte";
  import { formatDay } from "$lib/utils/days.js";
  import PillBtn from "../buttons/PillBtn.svelte";
  import { sink } from "$lib/utils/transitions.js";

  const label = $derived(
    `${gameStore.puzzleState.moves > 0 ? "Continue" : "Play"} ${formatDay(gameStore.selectedDay, { month: "short", day: "numeric" })}`,
  );
</script>

<div transition:sink>
  <PillBtn {label} onclick={() => gameStore.play()} />
</div>
