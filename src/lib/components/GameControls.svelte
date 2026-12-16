<script>
    import { gameStore } from "$lib/state/GameStore.svelte";
    import Timer from "./Timer.svelte";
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

    <button aria-label="Hint" class="hintBtn" onclick={getHint}>
        <span class="iconBox"><img src={hintIcon} alt="" width="20.5014" height="20.5014" /></span>
    </button>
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

    .hintBtn {
        all: unset;
        display: grid;
        place-items: center;
        width: 108px;
        height: 56px;
        border-radius: 28px;
        background: light-dark(var(--grey-2), var(--grey-8));
        cursor: pointer;
        transition: border-radius var(--slow) var(--shoot-ease), background-color var(--slow) ease, transform var(--fast) ease;

        img {
            display: block;
            transition: transform var(--slow) var(--shoot-ease);
        }

        &:active {
            transform: scale(0.9);
        }
        &:focus-visible {
            outline: 2px solid var(--text-color-primary);
            outline-offset: 2px;
        }
    }

    .iconBox {
        display: grid;
        place-items: center;
        width: 24px;
        height: 24px;
    }

    @media (prefers-color-scheme: dark) {
        .hintBtn img {
            filter: invert(1);
        }
    }

    @media (hover: hover) {
        .hintBtn:hover {
            border-radius: var(--rad-md);
            background: light-dark(var(--grey-3), var(--grey-7));
            img {
                transform: scale(1.15);
            }
        }
    }
</style>
