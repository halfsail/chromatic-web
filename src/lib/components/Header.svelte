<script>
    import { gameStore } from "$lib/state/GameStore.svelte";
    import { formatDay } from "$lib/utils/days.js";
    import settingsIcon from "$lib/assets/icons/settings.svg";
    import backIcon from "$lib/assets/icons/back.svg";
    import laurelIcon from "$lib/assets/icons/laurel.svg";

    const onStart = $derived(gameStore.screen === "start");
    // A first-time player has no start screen to go back to yet.
    const canGoBack = $derived(gameStore.screen === "playing" && !gameStore.isTutorial);
    const longDate = $derived(
        formatDay(gameStore.selectedDay, { month: "long", day: "numeric", year: "numeric" }),
    );
</script>

<nav>
    {#if canGoBack}
        <button class="iconBtn" aria-label="Back to all days" onclick={() => gameStore.backToStart()}>
            <img class="icon" src={backIcon} alt="" width="24" height="24" />
        </button>
    {:else}
        <!-- Opens the settings screen, which isn't built yet. -->
        <button class="iconBtn" aria-label="Settings">
            <img class="icon" src={settingsIcon} alt="" width="21.5" height="19.5" />
        </button>
    {/if}

    <!-- The start screen's Play button already carries the date. -->
    <div class="content">
        <h1 class:large={onStart}>Chromatic</h1>
        {#if !onStart}<p>{longDate}</p>{/if}
    </div>

    {#if !gameStore.isTutorial}
        <div class="streak" role="img" aria-label="{gameStore.streak} day streak">
            <span class="laurel">
                <img class="icon" src={laurelIcon} alt="" width="15.8295" height="21.5469" />
                <img class="icon left" src={laurelIcon} alt="" width="15.8295" height="21.5469" />
            </span>
            {gameStore.streak}
        </div>
    {/if}
</nav>

<style>
    /* Equal side columns keep the title centered whatever the streak's width. */
    nav {
        width: 100%;
        min-height: 50px;
        display: grid;
        grid-template-columns: 1fr auto 1fr;
        align-items: center;
        flex-shrink: 0;
    }

    .content {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
        text-align: center;
    }

    h1 {
        margin: 0;
        font-size: var(--font-xl);
        font-weight: 600;
        line-height: normal;
        letter-spacing: 0;
        color: var(--text-color-primary);

        &.large {
            font-size: var(--font-2xl);
            font-weight: 500;
            letter-spacing: -0.02em;
        }
    }

    p {
        font-size: var(--font-md);
        line-height: normal;
        color: var(--text-color-secondary);
    }

    .iconBtn {
        all: unset;
        background: light-dark(#eaebec, var(--grey-8));
        display: grid;
        place-items: center;
        width: 50px;
        height: 50px;
        border-radius: var(--rad-round);
        cursor: pointer;
        transition: background-color var(--fast) ease, transform var(--fast) ease;

        &:active {
            transform: scale(0.9);
        }
        &:focus-visible {
            outline: 2px solid var(--text-color-primary);
        }
    }

    .streak {
        background: light-dark(#eaebec, var(--grey-8));
        justify-self: end;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        min-width: 74px;
        height: 50px;
        padding-inline: 16px;
        border-radius: 25px;
        font-size: var(--font-xl);
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        color: var(--text-color-primary);
    }

    /* One branch, mirrored for the other side */
    .laurel {
        position: relative;
        width: 24px;
        height: 24px;

        img {
            position: absolute;
            top: 1.73px;
            left: 5.83px;
        }
        .left {
            left: 2.34px;
            transform: scaleX(-1);
        }
    }

    .icon {
        display: block;
    }

    @media (prefers-color-scheme: dark) {
        .icon {
            filter: invert(1);
        }
    }

    @media (hover: hover) {
        .iconBtn:hover {
            background-color: light-dark(var(--grey-3), var(--grey-7));
        }
    }
</style>
