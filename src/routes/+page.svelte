<script>
import { onMount } from 'svelte';

import { gameStore } from "$lib/state/GameStore.svelte";
import NewBoard from '$lib/components/NewBoard.svelte';
import Header from '$lib/components/Header.svelte';
import StartPanel from '$lib/components/start/StartPanel.svelte';
import EOG from '$lib/components/eog/EOG.svelte';

  onMount(async () => {
    gameStore.init();
    await gameStore.startNewPuzzle();
  });

</script>

<!-- Three global screens: start → playing → win. Header and board stay mounted
     across them; only the panel under the board changes. -->
<main data-screen={gameStore.screen}>
{#if gameStore.puzzleState}
<Header />
<!-- NewBoard sets its colors and draggables on mount, so remount it for each
     new puzzle (switching levels or retrying). The playing screen's controls
     live inside it because they need its hint function. -->
{#key `${gameStore.activeSlot}:${gameStore.puzzleState.startedAt}`}
  <NewBoard />
{/key}
{#if gameStore.screen === "start"}
  <StartPanel />
{:else if gameStore.screen === "win"}
  <EOG />
{/if}
{:else}
  <p>Loading…</p>
{/if}
</main>


<style>
    main {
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
        filter: hue-rotate(var(--hueRotate, 0deg));
    }
</style>
