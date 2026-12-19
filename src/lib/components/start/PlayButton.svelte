<script>
  import { gameStore } from "$lib/state/GameStore.svelte";
  import { formatDay } from "$lib/utils/days.js";
  import PillBtn from "../buttons/PillBtn.svelte";
  import { recede } from "$lib/utils/transitions.js";

  const level = $derived(
    gameStore.isRandom ? "Random Level" : formatDay(gameStore.selectedDay, { month: "short", day: "numeric" }),
  );
  const label = $derived(`${gameStore.puzzleState.moves > 0 ? "Continue" : "Play"} ${level}`);
</script>

<div transition:recede>
  <PillBtn {label} width={gameStore.isRandom ? "max-content" : undefined} onclick={() => gameStore.play()} />
</div>
