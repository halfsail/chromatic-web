<script>
import { onMount } from 'svelte';

import { gameStore } from "$lib/state/GameStore.svelte";
import NewBoard from '$lib/components/NewBoard.svelte';
import Header from '$lib/components/Header.svelte';
import DayList from '$lib/components/start/DayList.svelte';
import PlayButton from '$lib/components/start/PlayButton.svelte';
import { sink } from '$lib/utils/transitions.js';
import { initFeedback } from '$lib/utils/feedback.js';
import EOG from '$lib/components/eog/EOG.svelte';

  // Playing swaps the panels under the board for the game controls. While the
  // panels animate away they're taken out of the layout, pinned where they were,
  // so the controls can move in underneath. Pre-effects run ahead of the DOM
  // update, so this measures them before anything moves.
  // svelte-ignore non_reactive_update
  let lobby;
  let box;
  $effect.pre(() => {
    if (gameStore.screen !== "playing" || !lobby) return;
    const { offsetTop: top, offsetLeft: left, offsetWidth: width, offsetHeight: height } = lobby;
    box = { top: `${top}px`, left: `${left}px`, width: `${width}px`, height: `${height}px` };
  });
  const pin = () => Object.assign(lobby.style, { position: "absolute", pointerEvents: "none", ...box });
  const unpin = () => lobby.removeAttribute("style");

  onMount(initFeedback);

  onMount(async () => {
    gameStore.init();
    await gameStore.startNewPuzzle();
  });

</script>

<!-- Three global screens: start → playing → win. Header and board stay mounted
     across them; only what's under the board changes. Start and win share one
     layout, so browsing days only swaps the board and the panel between it and
     the day list. -->
<main data-screen={gameStore.screen}>
{#if gameStore.puzzleState}
<Header />
<!-- NewBoard sets its colors and draggables on mount, so remount it for each
     new puzzle (switching days or retrying). The playing screen's controls live
     inside it because they need its hint function. -->
{#key `${gameStore.puzzleState.puzzleId}:${gameStore.puzzleState.startedAt}`}
  <NewBoard />
{/key}
{#if gameStore.screen !== "playing"}
  <div class="lobby" bind:this={lobby} transition:sink onoutrostart={pin} onintrostart={unpin}>
    <div class="panel">
      {#if gameStore.screen === "win"}
        <EOG />
      {:else}
        <PlayButton />
      {/if}
    </div>
    <DayList />
  </div>
{/if}
{:else}
  <p>Loading…</p>
{/if}
</main>


<style>
    main {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        height: 100%;
        width: 100%;
        max-width: 450px;
        margin: 0 auto;
        padding: calc(var(--topBottomPadding) + env(safe-area-inset-top)) var(--sidePadding)
            calc(var(--topBottomPadding) + env(safe-area-inset-bottom));
        gap: var(--boardGaps);
        color: var(--text-color-primary);
        isolation: isolate; /* keeps the board's glow above the page background */
    }

    .lobby {
        align-self: stretch;
        flex: 1 0 auto;
        display: flex;
        flex-direction: column;
        gap: var(--boardGaps);
    }

    /* Tall enough for the results, so the day list stays put whichever is shown.
       Taller screens space things out a little more. */
    .panel {
        flex: 1 0 129px;
        max-height: 150px;
        display: grid;
        grid-template-columns: 100%; /* anything wider hangs over both sides equally */
        place-items: center;

        :global(> *) {
            grid-area: 1 / 1; /* both, while one replaces the other */
        }
    }
</style>
