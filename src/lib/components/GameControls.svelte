<script>
    import { gameStore } from "$lib/state/GameStore.svelte";
    import Button from "./buttons/Button.svelte";
    import Icon from "./Icon.svelte";
    import RankBar from "./RankBar.svelte";
    import NumberFlow from "@number-flow/svelte";
    import { scale } from "svelte/transition";
    import { prefersReducedMotion } from "svelte/motion";
    import { anim } from "$lib/animations.svelte.js";
    import { curve, numberTiming } from "$lib/utils/curves.js";
    import { starsInPlay } from "$lib/utils/puzzle.js";
    import hintIcon from "$lib/assets/icons/wand.svg";
    let { getHint } = $props();

    const rank = $derived(starsInPlay(gameStore.puzzleState));

    // Once there's nothing left to lose the count fades out, still reading
    // "1 swap left for 2 stars".
    const swapsLeft = $derived(rank.swapsLeft ?? 1);
    const starsKept = $derived(Math.max(rank.stars, 2));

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
        <RankBar stars={rank.stars} />
        <p class="swaps" class:spent={rank.swapsLeft === null} aria-hidden={rank.swapsLeft === null}>
            <NumberFlow value={swapsLeft} {...numberTiming(anim.numbers.swaps)} /> {swapsLeft === 1 ? "swap" : "swaps"} left for {starsKept} stars
        </p>
    </div>    
    {/if}

    <Button width="108px" height="56px" onclick={getHint}>
        <span class="hint"><Icon src={hintIcon} />Hint</span>
    </Button>
</section>
{/if}


<style>
    .controlContainer {
        width: 100%;
        max-width: 341px; /* the board's */
        height: var(--controlsHeight);
        margin: 0 auto;
        padding: 1rem 0 1rem 1rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        flex-shrink: 0;

        /* Just the hint button */
        &.relaxed {
            justify-content: center;
            padding-left: 0;
        }
    }

    .col {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 8px;

        p {
            line-height: normal;
        }

        .swaps {
            font-size: var(--font-sm);
            color: var(--text-color-secondary);
            font-variant-numeric: tabular-nums;
            white-space: nowrap;
            transition: opacity 300ms ease;

            &.spent {
                opacity: 0;
            }
        }
    }

    .hint {
        display: flex;
        align-items: center;
        gap: 8px;
        padding-right: 2px; /* evens out the space around the icon */
        font-size: var(--font-sm);
        font-weight: 500;
    }
</style>
