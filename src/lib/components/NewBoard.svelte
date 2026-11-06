<script>
    import { gsap } from "gsap";
    import { Draggable } from "gsap/Draggable";
    import { onMount, tick } from "svelte";
    import { gameStore } from "$lib/state/GameStore.svelte";
    import chroma from "chroma-js";
    import GameControls from "./GameControls.svelte";
    import lockDark from "$lib/assets/icons/lock-dark.svg";
    import lockLight from "$lib/assets/icons/lock-light.svg";

    let itemElements = $state([]);
    let boardElement;

    const isLocked = (pos) => gameStore.puzzleState.lockedIndexes.includes(pos);

    // Dark lock on light tiles, light lock on dark ones (both from Figma).
    const lockFor = (color) => (chroma(color).luminance() > 0.4 ? lockDark : lockLight);

    // Corner tiles carry the board's rounded corners, for any grid size.
    const corners = $derived.by(() => {
        const { cols, rows } = gameStore.puzzleState;
        const last = cols * rows - 1;
        return { [0]: "tl", [cols - 1]: "tr", [last - cols + 1]: "bl", [last]: "br" };
    });

    let draggables = [];

    // Tiles only move on the playing screen.
    $effect(() => {
        const playing = gameStore.screen === "playing";
        draggables.forEach((d) => (playing ? d.enable() : d.disable()));
    });

    onMount(() => {
        setLevelColors()
        gsap.registerPlugin(Draggable);

        const instances = (draggables = Draggable.create(itemElements, {
            type: "x,y",
            bounds: boardElement,
            edgeResistance: 0.65,
            onDragStart() {
                if (isLocked(Number(this.target.dataset.position))) return;
                this.target.classList.add("dragging");
                gsap.to(this.target, { scale: DRAG_SCALE, duration: 0.15, ease: "power2.out", overwrite: "auto" });
            },
            onDragEnd() {
                // POSITION in the grid (not the color value)
                const from = Number(this.target.dataset.position);

                const targetEl = isLocked(from) ? null : itemElements.find((el, i) => i !== from && !isLocked(i) && this.hitTest(el, "50%"));

                // where the dragged swatch was released, relative to its slot
                const drop = { x: this.x, y: this.y };

                const lifted = this.target.classList.contains("dragging");

                // snap the dragged swatch back visually
                gsap.set(this.target, { x: 0, y: 0, scale: 1 });

                if (isLocked(from)) return;
                if (!targetEl) {
                    // no target: glide back home (corners ease back via CSS)
                    this.target.classList.remove("dragging");
                    gsap.fromTo(
                        this.target,
                        { ...drop, scale: lifted ? DRAG_SCALE : 1 },
                        { x: 0, y: 0, scale: 1, duration: SWAP_DURATION, ease: "power3.out", overwrite: true },
                    );
                    return;
                }
                swapColors(from, Number(targetEl.dataset.position), { drop, lifted });
            },
        }));
        if (gameStore.screen !== "playing") instances.forEach((d) => d.disable());

        return () => instances.forEach((d) => d.kill());
    });

    const DRAG_SCALE = 1.2;
    const SWAP_DURATION = 0.25;
    const HINT_DURATION = 0.35;

    // Toggle a class without animating the change (flush styles in between)
    function toggleInstantly(el, cls, on) {
        el.style.transition = "none";
        el.classList.toggle(cls, on);
        el.offsetWidth;
        el.style.transition = "";
    }

    const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Swatch elements stay put per position; only their colors change. So after
    // a swap, offset each swatch back to where its new color came from and
    // tween it home (FLIP). `drop` = drag offset, so the dragged color continues
    // from where it was released. `hint` adds a lift for programmatic swaps.
    async function animateSwap(from, to, { drop = { x: 0, y: 0 }, hint = false, lifted = false } = {}) {
        await tick(); // DOM now shows the swapped colors, not yet painted
        const a = itemElements[from];
        const b = itemElements[to];

        // The dragged color now lives in `b`, so hand the lifted look over to it
        // and let its corners ease back while it lands.
        if (lifted) {
            toggleInstantly(a, "dragging", false);
            if (!reduceMotion()) {
                toggleInstantly(b, "dragging", true);
                requestAnimationFrame(() => b.classList.remove("dragging"));
            }
        }
        if (reduceMotion()) return;

        const dx = a.offsetLeft - b.offsetLeft;
        const dy = a.offsetTop - b.offsetTop;
        const tween = {
            x: 0,
            y: 0,
            scale: 1,
            duration: hint ? HINT_DURATION : SWAP_DURATION,
            ease: hint ? "power2.inOut" : "power3.out",
            overwrite: true,
            clearProps: "zIndex",
        };

        // `to` now shows the color that came from `from` (the dragged one)
        gsap.fromTo(b, { x: dx + drop.x, y: dy + drop.y, scale: hint ? 1.15 : lifted ? DRAG_SCALE : 1, zIndex: 30 }, { ...tween });
        gsap.fromTo(a, { x: -dx, y: -dy, scale: hint ? 1.15 : 1, zIndex: 20 }, { ...tween });

        // little settle pop on tiles that just landed in place
        for (const [el, pos] of [[a, from], [b, to]]) {
            if (isLocked(pos)) {
                gsap.fromTo(el, { scale: 1 }, { scale: 1.08, duration: 0.12, yoyo: true, repeat: 1, ease: "power1.out", delay: tween.duration });
            }
        }
    }

    async function swapColors(from, to, animation = {}) {
        const grid = [...gameStore.puzzleState.scramble];
        [grid[from], grid[to]] = [grid[to], grid[from]];

        // check against the NEW grid
        const locks = new Set(gameStore.puzzleState.lockedIndexes);
        if (grid[from] === from) locks.add(from);
        if (grid[to] === to) locks.add(to);

        // applyScramble updates state synchronously, then persists
        const saved = gameStore.applyScramble(grid, [...locks].sort((a, b) => a - b), { hint: animation.hint });
        animateSwap(from, to, animation);
        await saved;
        await didWin();
    }

function getHint() {
    const scramble = gameStore.puzzleState.scramble;
    const locked = new Set(gameStore.puzzleState.lockedIndexes);

    // slots whose value is wrong and that aren't locked
    const wrong = scramble
        .map((tile, index) => ({ tile, index }))
        .filter(({ tile, index }) => tile !== index && !locked.has(index));

    if (wrong.length === 0) return;
    const { index, tile } = wrong[Math.floor(Math.random() * wrong.length)];
    swapColors(index, tile, { hint: true });
}

async function didWin() {
    const scramble = gameStore.puzzleState.scramble;
    const isComplete = scramble.every((tile, index) => tile === index);
    if (isComplete) {
        await gameStore.recordGameCompletion({ won: true });
    }
}

    function setLevelColors() {
      document.documentElement.style.setProperty("--color0", gameStore.puzzleState.keyColors[0]);
      document.documentElement.style.setProperty("--color1", gameStore.puzzleState.keyColors[1]);
      document.documentElement.style.setProperty("--color2", gameStore.puzzleState.keyColors[2]);
      document.documentElement.style.setProperty("--color3", gameStore.puzzleState.keyColors[3]);
    }
</script>
    
<section
    class:complete={gameStore.isWon}
    class="boardContainer screen-{gameStore.screen}"
>
    <section
        class="board"
        style="--colSize: {gameStore.puzzleState.cols}; --rowSize: {gameStore.puzzleState.rows};"
        bind:this={boardElement}
    >
         {#each gameStore.puzzleState.scramble as cell, i}
            {@const color = gameStore.puzzleState.palette[cell]}
            <div
                class="swatch {corners[i] ?? ''}"
                class:locked={gameStore.puzzleState.lockedIndexes.includes(i)}
                style="--background: {color};"
                bind:this={itemElements[i]}
                data-index={cell}
                data-position={i}
            >
                <img class="lock" src={lockFor(color)} alt="" width="15.0588" height="12.9867" />
            </div>
        {/each}
    </section>
</section>

{#if gameStore.screen === "playing"}
<GameControls getHint={getHint} />
{/if}


<style>
    .boardContainer {
        --cornerRadius: var(--rad-board);
        position: relative;
        width: 100%;
        max-width: 320px;
        flex: 1 1 0;
        min-height: 0;
        max-height: 548px;
        display: grid;
        border-radius: var(--cornerRadius);
        margin: 0 auto;
        background-color: var(--surface-raised);
        box-shadow: inset 0 0 0 2px var(--surface-inset);
        filter: hue-rotate(var(--hueRotate));
        transition: max-height var(--gentle) var(--spring-glide);
    }

    /* Start and win leave room for their panels under the board. */
    .boardContainer.screen-start,
    .boardContainer.complete {
        max-height: 487px;
    }

    .boardContainer.complete {
        background: var(--levelGradient);
        overflow: hidden;
        .board {
            filter: blur(40px) saturate(1.1);
            opacity: .25;
            overflow: hidden;
            pointer-events: none;
        }

        .lock {
          display: none;
        }
    }

    .board {
        display: grid;
        grid-template-columns: repeat(var(--colSize), 1fr);
        grid-template-rows: repeat(var(--rowSize), 1fr);
        grid-column: 1/-1;
        grid-row: 1/-1;
        border-radius: var(--cornerRadius);
        transform: scaleY(1);
        transition: opacity 350ms ease-in-out;

        @starting-style {
            transform: scaleY(0);
        }
    }

    .swatch {
        display: grid;
        place-items: center;
        position: relative;
        transform-origin: center center;
        transition:
            box-shadow,
            scale,
            background,
            filter var(--gentle) ease,
            border-radius 200ms var(--shoot-ease);
        will-change: transform;
        background-color: var(--background);

        transform: scale(1);
        border-radius: 0;

        .lock {
            display: block;
            opacity: 0;
            transform: scale(0.5);
            transition: all 200ms var(--shoot-ease);
        }
    }

    /* Start screen: a grey preview of the puzzle with only the locked tiles in color. */
    .screen-start .swatch:not(.locked) {
        filter: grayscale(1);
    }

    .swatch.locked {
        cursor: not-allowed;
        .lock {
            opacity: 1;
            transform: scale(1);
        }
    }

    .swatch.tl {
        border-top-left-radius: var(--cornerRadius);
    }
    .swatch.tr {
        border-top-right-radius: var(--cornerRadius);
    }
    .swatch.bl {
        border-bottom-left-radius: var(--cornerRadius);
    }
    .swatch.br {
        border-bottom-right-radius: var(--cornerRadius);
    }

    .swatch.dragover {
        border-radius: 16px;
        z-index: 10;
        border: 1px solid rgba(0, 0, 0, 0.15);
    }

    :global(.swatch.dragging) {
        cursor: grabbing !important;
        border-radius: 10px !important;
        pointer-events: none;
    }

    /* Hide lock icon while dragging (improves visual clarity) */
    :global(.swatch.dragging) .lock {
        opacity: 0 !important;
        visibility: hidden !important;
    }

    /* Hide lock icon while programmatically swapping/animating */
    .swatch.swapping .lock {
        opacity: 0;
        visibility: hidden;
    }

    .screen-playing .swatch:active {
        z-index: 10;
    }

    @media (hover: hover) {
        .screen-playing .swatch:not(.locked):hover {
            z-index: 10;
            border: 1px solid rgba(0, 0, 0, 0.35);
        }

        .swatch.locked:hover .lock {
            transform: scale(1.2);
        }
    }
</style>
