<script>
    import { gameStore } from "$lib/state/GameStore.svelte";
    import menuIcon from "$lib/assets/icons/menu.svg";
    import settingsIcon from "$lib/assets/icons/settings.svg";

    // puzzleId starts with the puzzle's "YYYY-MM-DD" → "August 19, 2026"
    const longDate = $derived.by(() => {
        const [year, month, day] = gameStore.puzzleState.puzzleId.slice(0, 10).split("-");
        return new Intl.DateTimeFormat("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
            timeZone: "UTC",
        }).format(new Date(Date.UTC(year, month - 1, day)));
    });
</script>

<!-- Menu and settings open the menu state, which isn't built yet. -->
<nav>
    <button class="iconBtn" aria-label="Menu">
        <span class="iconBox"><img class="icon" src={menuIcon} alt="" width="17.5" height="15.5" /></span>
    </button>

    <div class="content">
        <h1>Chromatic</h1>
        <p>{longDate}</p>
    </div>

    <button class="iconBtn" aria-label="Settings">
        <img class="icon" src={settingsIcon} alt="" width="24" height="24" />
    </button>
</nav>

<style>
    nav {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-shrink: 0;
    }

    .content {
        flex: 1;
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
    }

    p {
        font-size: var(--font-md);
        line-height: normal;
        color: var(--text-color-secondary);
    }

    .iconBtn {
        all: unset;
        display: grid;
        place-items: center;
        width: 40px;
        height: 40px;
        border-radius: var(--rad-round);
        opacity: 0.7;
        cursor: pointer;
        transition: opacity var(--fast) ease, background-color var(--fast) ease, transform var(--fast) ease;

        &:active {
            transform: scale(0.9);
        }
        &:focus-visible {
            outline: 2px solid var(--text-color-primary);
        }
    }

    /* menu glyph sits inside a 24px icon box, like the Figma icon component */
    .iconBox {
        display: grid;
        place-items: center;
        width: 24px;
        height: 24px;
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
            opacity: 1;
            background-color: var(--surface-inset);
        }
    }
</style>
