<script>
    import { gameStore } from "$lib/state/GameStore.svelte";
    import Timer from "./Timer.svelte";
    import RoundBtn from "./buttons/RoundBtn.svelte";
    import NumberFlow from "@number-flow/svelte";
    import { scale } from "svelte/transition";
    import { prefersReducedMotion } from "svelte/motion";
    import { anim } from "$lib/animations.svelte.js";
    import { curve } from "$lib/utils/curves.js";
    import hintIcon from "$lib/assets/icons/hint.svg";
    let { getHint } = $props();

    const movesLeft = $derived(Math.max((gameStore.puzzleState.par + 5) - gameStore.puzzleState.moves, 0));

    function popIn(node) {
        const { curve: transition, delay, startScale } = anim.controlsIn;
        const { ms, ease } = curve(transition);
        return scale(node, {
            start: prefersReducedMotion.current ? 1 : startScale,
            duration: ms,
            delay: delay * 1000,
            easing: ease,
        });
    }
</script>

{#if gameStore.puzzleState.status !== 'won'}
<!-- Waits for the day list to be mostly out of the way (see DayList). -->
<section
    class="controlContainer"
    class:relaxed={gameStore.settings.relaxedMode}
    in:popIn|global
>
    {#if gameStore.settings.relaxedMode === false}
    <div class="col">
        <p class="timer"><Timer /></p>
        {#if movesLeft > 1}
        <p class="par"><NumberFlow value={movesLeft} /> swaps remaining</p>
        {:else}
        <p class="par"><NumberFlow value={gameStore.puzzleState.moves} /> swaps used</p>
        {/if}
    </div>    
    {/if}

    <RoundBtn
        label="Hint"
        icon={{ src: hintIcon, width: 20.5014, height: 20.5014 }}
        width="108px"
        height="56px"
        onclick={getHint}
    />
</section>
{/if}


<style>
    .controlContainer {
        width: 100%;
        max-width: 300px;
        height: var(--controlsHeight);
        margin: 0 auto;
        padding: 1rem 0.5rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 2rem;
        flex-shrink: 0;

        /* Just the hint button */
        &.relaxed {
            justify-content: center;
        }
    }

    .col {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 4px;

        p {
            line-height: normal;
        }

        .timer {
            font-weight: 700;
            font-size: var(--font-xl);
            color: var(--text-color-primary);
        }

        .par {
            font-size: var(--font-sm);
            color: var(--text-color-secondary);
        }
    }
</style>
