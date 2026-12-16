<script>
    import { gsap } from "gsap";
    import { Draggable } from "gsap/Draggable";
    import { onMount, tick } from "svelte";
    import { gameStore } from "$lib/state/GameStore.svelte";
    import chroma from "chroma-js";
    import GameControls from "./GameControls.svelte";
    import PlayButton from "./start/PlayButton.svelte";
    import FirstGoal from "./start/FirstGoal.svelte";
    import lockIcon from "$lib/assets/icons/lock.svg";

    let itemElements = $state([]);
    let boardElement;

    const isLocked = (pos) => gameStore.puzzleState.lockedIndexes.includes(pos);

    // Fallback for browsers without CSS contrast-color(): true when a tile is
    // light enough to need a dark lock.
    const isLight = (color) => chroma(color).luminance() > 0.4;

    // Corner tiles carry the board's rounded corners, for any grid size.
    const corners = $derived.by(() => {
        const { cols, rows } = gameStore.puzzleState;
        const last = cols * rows - 1;
        return { [0]: "tl", [cols - 1]: "tr", [last - cols + 1]: "bl", [last]: "br" };
    });

    let draggables = [];
    // Each tile waits a random 0–600ms before fading from grey to color when
    // play starts. Picked once per board, so they don't change on re-render.
    const colorDelays = gameStore.puzzleState.scramble.map(() => Math.round(Math.random() * 600));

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
                this.target._arc?.kill(); // grabbed mid-swap: stop its arc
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
    const SWAP_DURATION = 0.32;
    const HINT_DURATION = 0.45;
    const ARC_BEND = 0.35; // how far paths bow out, as a share of the distance
    const ARC_LIFT = 0.06; // extra scale at the top of the displaced tile's arc

    // Tween a swatch from offset `start` home to (0, 0) along a curve instead
    // of a straight line: a quadratic Bézier whose control point sits off to
    // one side of the path's midpoint. Two tiles trading places get opposite
    // offsets, so they bow out to opposite sides and pass each other.
    function arcHome(el, start, { duration, ease, fromScale = 1, lift = 0, zIndex }) {
        el._arc?.kill();
        gsap.killTweensOf(el, "x,y,scale");
        const control = { x: start.x / 2 - start.y * ARC_BEND, y: start.y / 2 + start.x * ARC_BEND };
        gsap.set(el, { x: start.x, y: start.y, scale: fromScale, zIndex });
        const progress = { t: 0 };
        el._arc = gsap.to(progress, {
            t: 1,
            duration,
            ease,
            onUpdate() {
                const t = progress.t;
                const u = 1 - t;
                gsap.set(el, {
                    x: u * u * start.x + 2 * u * t * control.x,
                    y: u * u * start.y + 2 * u * t * control.y,
                    scale: fromScale + (1 - fromScale) * t + lift * Math.sin(Math.PI * t),
                });
            },
            onComplete() {
                gsap.set(el, { x: 0, y: 0, scale: 1, clearProps: "zIndex" });
                el._arc = null;
            },
        });
    }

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
            duration: hint ? HINT_DURATION : SWAP_DURATION,
            ease: hint ? "power2.inOut" : "power2.out",
        };

        // `to` now shows the color that came from `from` (the dragged one). It
        // starts where it was dropped, usually close by, so its arc is small.
        arcHome(b, { x: dx + drop.x, y: dy + drop.y }, { ...tween, fromScale: hint ? 1.15 : lifted ? DRAG_SCALE : 1, zIndex: 30 });
        // The displaced color makes the long trip back, hopping slightly as it goes.
        arcHome(a, { x: -dx, y: -dy }, { ...tween, fromScale: hint ? 1.15 : 1, lift: ARC_LIFT, zIndex: 20 });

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
    style="--colSize: {gameStore.puzzleState.cols}; --rowSize: {gameStore.puzzleState.rows};"
>
    <section
        class="board"
        style:--lockIcon={`url("${lockIcon}")`}
        bind:this={boardElement}
    >
         {#each gameStore.puzzleState.scramble as cell, i}
            {@const color = gameStore.puzzleState.palette[cell]}
            <div
                class="swatch {corners[i] ?? ''}"
                class:locked={gameStore.puzzleState.lockedIndexes.includes(i)}
                style="--background: {color}; --colorDelay: {colorDelays[i]}ms;"
                bind:this={itemElements[i]}
                data-index={cell}
                data-position={i}
            >
                <span class="lock" class:onLight={isLight(color)}></span>
            </div>
        {/each}
    </section>
    {#if gameStore.screen === "start"}
    <PlayButton />
    {/if}
</section>

{#if gameStore.isTutorial && gameStore.puzzleState.moves === 0}
<FirstGoal />
{:else if gameStore.screen === "playing"}
<GameControls getHint={getHint} />
{/if}


<style>
    .boardContainer {
        --cornerRadius: var(--rad-board);
        position: relative;
        width: 100%;
        max-width: 341px;
        flex: 1 1 0;
        min-height: 0;
        max-height: 555px;
        display: grid;
        border-radius: var(--cornerRadius);
        margin: 0 auto;
        background-color: var(--surface-raised);
        box-shadow: inset 0 0 0 2px var(--surface-inset);
        filter: hue-rotate(var(--hueRotate));
    }

    /* The Play button hangs below the board, sized against it (see PlayButton). */
    .boardContainer.screen-start {
        container-type: size;
        margin-bottom: 46px;
    }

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
            /* each tile colors in after its own random delay */
            filter 450ms ease var(--colorDelay, 0ms),
            border-radius 200ms var(--shoot-ease);
        will-change: transform;
        background-color: var(--background);

        transform: scale(1);
        border-radius: 0;

        /* The Figma lock shape as a mask, so its color can come from CSS. */
        .lock {
            display: block;
            width: 15.0588px;
            height: 12.9867px;
            mask: var(--lockIcon) center / contain no-repeat;
            background-color: white;
            opacity: 0;
            transform: scale(0.5);
            transition: all 200ms var(--shoot-ease);
        }

        .lock.onLight {
            background-color: black;
        }

        /* Black or white, whichever contrasts more with the tile. */
        @supports (color: contrast-color(red)) {
            .lock,
            .lock.onLight {
                background-color: contrast-color(var(--background));
            }
        }
    }

    /* Start screen: a grey preview of the puzzle with only the locked tiles in
       color. Greys are squeezed into a light range (about #9a to #f4) so dark
       palettes don't look gloomy and the locked colors stand out. */
    .screen-start .swatch:not(.locked) {
        filter: grayscale(1) contrast(0.25) brightness(1.54);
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
