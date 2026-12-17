<script>
    import { gameStore } from "$lib/state/GameStore.svelte";
    import { formatDay } from "$lib/utils/days.js";
    import menuIcon from "$lib/assets/icons/menu.svg";
    import backIcon from "$lib/assets/icons/back.svg";
    import RoundBtn from "./buttons/RoundBtn.svelte";
    import StreakBtn from "./buttons/StreakBtn.svelte";

    // A first-time player has no start screen to go back to yet.
    const canGoBack = $derived(gameStore.screen === "playing" && !gameStore.isTutorial);
    const date = $derived(
        formatDay(gameStore.selectedDay, { month: "short", day: "numeric", year: "numeric" }),
    );
</script>

<nav>
    {#if canGoBack}
        <RoundBtn label="Back to all days" icon={{ src: backIcon }} onclick={() => gameStore.backToStart()} />
    {:else}
        <!-- Opens the menu, which isn't built yet. -->
        <RoundBtn label="Menu" icon={{ src: menuIcon, width: 17.5, height: 15.5 }} />
    {/if}

    <h1>Chromatic</h1>

    {#if !gameStore.isTutorial}
        <div class="streak">
            <StreakBtn streak={gameStore.streak} />
        </div>
    {/if}

    <p class="dateText">{date}</p>
</nav>

<style>
    /* Equal side columns keep the title centered whatever the streak's width. */
    nav {
        width: 100%;
        grid-template-rows: 50px auto;
        display: grid;
        grid-template-columns: 1fr auto 1fr;
        align-items: center;
        flex-shrink: 0;
    }

    .dateText {
        font-size: var(--font-sm);
    }

    h1 {
        grid-column: 2;
        margin: 0;
        font-size: var(--font-lg);
        font-weight: 500;
        line-height: normal;
        letter-spacing: -0.02em;
        color: var(--text-color-primary);
    }

    p {
        grid-area: 2 / 1 / auto / -1;
        text-align: center;
        line-height: 24px;
        color: var(--text-color-secondary);
    }

    .streak {
        justify-self: end;
    }
</style>
