<script>
    import NumberFlow, { NumberFlowGroup } from "@number-flow/svelte";
    import { gameStore } from "$lib/state/GameStore.svelte";
    import { formatDay } from "$lib/utils/days.js";
    import { anim } from "$lib/animations.svelte.js";
    import { numberTiming } from "$lib/utils/curves.js";
    import settingsIcon from "$lib/assets/icons/settings.svg";
    import backIcon from "$lib/assets/icons/back.svg";
    import RoundBtn from "./buttons/RoundBtn.svelte";
    import StreakBtn from "./buttons/StreakBtn.svelte";
    import SettingsDialog from "./modals/SettingsDialog.svelte";
    import StatsDialog from "./modals/StatsDialog.svelte";

    let settings;
    let stats;

    // A first-time player has no start screen to go back to yet.
    const canGoBack = $derived(gameStore.screen === "playing" && !gameStore.isTutorial);
    const month = $derived(formatDay(gameStore.selectedDay, { month: "short" }));
    const day = $derived(Number(formatDay(gameStore.selectedDay, { day: "numeric" })));
    const timing = $derived(numberTiming(anim.numbers.date));
    const year = $derived(Number(formatDay(gameStore.selectedDay, { year: "numeric" })));
</script>

<nav>
    {#if canGoBack}
        <RoundBtn label="Back to all days" icon={{ src: backIcon }} onclick={() => gameStore.backToStart()} />
    {:else}
        <RoundBtn label="Settings" icon={{ src: settingsIcon, width: 21.5, height: 19.5 }} onclick={() => settings.open()} />
    {/if}

    <h1>Chromatic</h1>

    {#if !gameStore.isTutorial}
        <div class="streak">
            <StreakBtn streak={gameStore.streak} onclick={() => stats.open()} />
        </div>
    {/if}

    <p class="dateText">
        {#if gameStore.isRandom}
            Random Level
        {:else}
            <NumberFlowGroup>
                <NumberFlow value={day} prefix="{month} " suffix="," {...timing} />
                <NumberFlow value={year} format={{ useGrouping: false }} {...timing} />
            </NumberFlowGroup>
        {/if}
    </p>
</nav>

<SettingsDialog bind:this={settings} />
<StatsDialog bind:this={stats} />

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
