<script>
import { onMount } from 'svelte';

import { gameStore } from "$lib/state/GameStore.svelte";
import NewBoard from '$lib/components/NewBoard.svelte';
import Header from '$lib/components/Header.svelte';
import DayList from '$lib/components/start/DayList.svelte';
import EOG from '$lib/components/eog/EOG.svelte';

  // Note where the day list sits before Play changes the layout, so it can
  // animate away from there. Pre-effects run ahead of the DOM update.
  let dayList;
  $effect.pre(() => {
    if (gameStore.screen === "playing") dayList?.measure();
  });

  onMount(async () => {
    gameStore.init();
    await gameStore.startNewPuzzle();
  });

</script>

<!-- Three global screens: start → playing → win. Header and board stay mounted
     across them; only the panels under the board change. The day list is shared
     by start and win, so browsing days keeps its scroll position. -->
<main data-screen={gameStore.screen}>
{#if gameStore.puzzleState}
<Header />
<!-- NewBoard sets its colors and draggables on mount, so remount it for each
     new puzzle (switching days or retrying). The Play button and the playing
     screen's controls live inside it: one is placed against the board's edge,
     the other needs its hint function. -->
{#key `${gameStore.puzzleState.puzzleId}:${gameStore.puzzleState.startedAt}`}
  <NewBoard />
{/key}
{#if gameStore.screen === "win"}
  <EOG />
{/if}
{#if gameStore.screen !== "playing"}
  <DayList bind:this={dayList} />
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
        filter: hue-rotate(var(--hueRotate, 0deg));
    }
</style>
