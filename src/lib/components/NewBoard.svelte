<script>
    import { gsap } from "gsap";
    import { Draggable } from "gsap/Draggable";
    import { onMount, tick, untrack } from "svelte";
    import { dev } from "$app/environment";
    import { gameStore } from "$lib/state/GameStore.svelte";
    import chroma from "chroma-js";
    import { prefersReducedMotion } from "svelte/motion";
    import { anim } from "$lib/animations.svelte.js";
    import { curve } from "$lib/utils/curves.js";
    import GameControls from "./GameControls.svelte";
    import PlayButton from "./start/PlayButton.svelte";
    import FirstGoal from "./start/FirstGoal.svelte";
    import lockIcon from "$lib/assets/icons/lock.svg";

    let itemElements = $state([]);
    let boardElement;
    let slot;
    let container;

    // On the start screen the board is the playing board scaled down as a whole,
    // so tiles keep their proportions and Play only has to scale it up. It's laid
    // out at its playing size and scaled around its center, which is the same
    // point on both screens. `slot` ends at the scaled board's lower edge, so what
    // comes below lines up with it.
    function fitStart() {
        if (gameStore.screen !== "start") return;
        const main = slot.parentElement;
        const { paddingBottom, rowGap } = getComputedStyle(main);
        const bottom = main.getBoundingClientRect().bottom - parseFloat(paddingBottom);
        // Space for the board and the controls below it once playing.
        slot.style.setProperty("--room", `${bottom - slot.getBoundingClientRect().top - parseFloat(rowGap)}px`);
        const { height } = slot.getBoundingClientRect();
        slot.style.setProperty("--startHeight", `${height}px`);
        // The slot is half the playing height (down to the center) plus half the
        // scaled height, so work back from there.
        const scale = Math.max((2 * height) / container.offsetHeight - 1, 0.1);
        slot.style.setProperty("--scale", scale);
    }

    $effect(() => {
        const observer = new ResizeObserver(fitStart);
        observer.observe(slot);
        observer.observe(slot.parentElement);
        return () => observer.disconnect();
    });

    // Animate between the two sizes: note where the board is before the DOM
    // updates, then scale from there. Interrupting picks up mid-way.
    let before;
    let zoom;
    $effect.pre(() => {
        gameStore.screen;
        before = container?.getBoundingClientRect();
    });
    $effect(() => {
        const { screen } = gameStore;
        zoom?.cancel(); // so the board is measured where it settles
        untrack(fitStart);
        if (!before || screen === "win" || prefersReducedMotion.current) return;
        const after = container.getBoundingClientRect();
        const center = (rect) => rect.top + rect.height / 2;
        const at = (rect) => `translateY(${center(rect) - center(after)}px) scale(${rect.width / container.offsetWidth})`;
        if (at(before) === at(after)) return;
        const { ms, css } = untrack(() => curve(anim.screenChange.curve)); // as in sink()
        zoom = container.animate({ transform: [at(before), at(after)] }, { duration: ms, easing: css });
    });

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

    // Each tile waits a random share of the stagger time before fading from grey
    // to color when play starts. Picked once per board, so they don't change on
    // re-render.
    const colorDelays = gameStore.puzzleState.scramble.map(() => Math.random());

    onMount(() => {
        setLevelColors()
        gsap.registerPlugin(Draggable);

        const instances = Draggable.create(itemElements, {
            type: "x,y",
            bounds: boardElement,
            edgeResistance: 0.65,
            onDragStart() {
                if (isLocked(Number(this.target.dataset.position))) return;
                this.target._arc?.kill(); // grabbed mid-swap: stop its arc
                this.target.classList.add("dragging");
                const { seconds, ease } = curve(anim.drag.pickUp);
                gsap.to(this.target, { scale: anim.drag.scale, duration: seconds, ease, overwrite: "auto" });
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
                    const { seconds, ease } = curve(anim.drag.missedDrop);
                    gsap.fromTo(
                        this.target,
                        { ...drop, scale: lifted ? anim.drag.scale : 1 },
                        { x: 0, y: 0, scale: 1, duration: seconds, ease, overwrite: true },
                    );
                    return;
                }
                swapColors(from, Number(targetEl.dataset.position), { drop, lifted });
            },
        });

        if (dev) window.addEventListener("debug:animate", preview);

        return () => {
            instances.forEach((d) => d.kill());
            if (dev) window.removeEventListener("debug:animate", preview);
        };
    });

    // Dev only: play a move on two random loose tiles for the animation panel,
    // without changing the puzzle.
    function preview({ detail: name }) {
        const loose = itemElements.map((_, i) => i).filter((i) => !isLocked(i));
        const [from, to] = gsap.utils.shuffle(loose);
        if (to === undefined) return;
        if (name === "settle") [from, to].forEach((i) => settle(itemElements[i]));
        else animateSwap(from, to, { hint: name === "hint" });
    }

    // Tween a swatch from offset `start` home to (0, 0) along a curve instead
    // of a straight line: a quadratic Bézier whose control point sits off to
    // one side of the path's midpoint. Two tiles trading places get opposite
    // offsets, so they bow out to opposite sides and pass each other.
    function arcHome(el, start, { duration, ease, fromScale = 1, lift = 0, zIndex }) {
        el._arc?.kill();
        gsap.killTweensOf(el, "x,y,scale");
        const { bend } = anim.swap;
        const control = { x: start.x / 2 - start.y * bend, y: start.y / 2 + start.x * bend };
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
        const { seconds, ease } = curve(hint ? anim.hint.curve : anim.swap.curve);
        const tween = { duration: seconds, ease };

        // `to` now shows the color that came from `from` (the dragged one). It
        // starts where it was dropped, usually close by, so its arc is small.
        arcHome(b, { x: dx + drop.x, y: dy + drop.y }, { ...tween, fromScale: hint ? anim.hint.startScale : lifted ? anim.drag.scale : 1, zIndex: 30 });
        // The displaced color makes the long trip back, hopping slightly as it goes.
        arcHome(a, { x: -dx, y: -dy }, { ...tween, fromScale: hint ? anim.hint.startScale : 1, lift: anim.swap.lift, zIndex: 20 });

        // little settle pop on tiles that just landed in place
        for (const [el, pos] of [[a, from], [b, to]]) {
            if (isLocked(pos)) settle(el, tween.duration);
        }
    }

    function settle(el, delay = 0) {
        const { scale, duration } = anim.settle;
        gsap.fromTo(el, { scale: 1 }, { scale, duration, yoyo: true, repeat: 1, ease: "power1.out", delay });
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
    
<div
    class="slot screen-{gameStore.screen}"
    style:--boardScale={anim.screenChange.boardScale}
    bind:this={slot}
>
<section
    bind:this={container}
    class:complete={gameStore.isWon}
    class="boardContainer screen-{gameStore.screen}"
    style="--colSize: {gameStore.puzzleState.cols}; --rowSize: {gameStore.puzzleState.rows};"
    style:--colorIn="{anim.colorIn.duration}s"
    style:--tileCorners="{anim.tile.corners}s"
    style:--tileLock="{anim.tile.lock}s"
    style:--boardFade="{anim.tile.boardFade}s"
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
                style="--background: {color}; --colorDelay: {colorDelays[i] * anim.colorIn.stagger}s;"
                bind:this={itemElements[i]}
                data-index={cell}
                data-position={i}
            >
                <span class="lock" class:onLight={isLight(color)}></span>
            </div>
        {/each}
    </section>
</section>
{#if gameStore.screen === "start"}
<PlayButton />
{/if}
</div>

{#if gameStore.isTutorial && gameStore.puzzleState.moves === 0}
<FirstGoal />
{:else if gameStore.screen === "playing"}
<GameControls getHint={getHint} />
{/if}


<style>
    .slot {
        --maxHeight: 555px;
        position: relative;
        width: 100%;
        max-width: 341px;
        flex: 1 1 0;
        min-height: 0;
        max-height: var(--maxHeight);
        margin: 0 auto;
    }

    /* Ends at the scaled board's lower edge, with room for the Play button, which
       hangs below. The custom properties are measured in fitStart(). */
    .slot.screen-start {
        --playingHeight: min(var(--maxHeight), var(--room, 100vh) - var(--controlsHeight));
        max-height: calc(var(--playingHeight) * (1 + var(--boardScale)) / 2);
        margin-bottom: 46px;

        .boardContainer {
            height: var(--playingHeight);
            transform: scale(var(--scale, 1));
        }
    }

    .slot.screen-win {
        --maxHeight: 487px;
    }

    .boardContainer {
        --cornerRadius: var(--rad-board);
        position: relative;
        width: 100%;
        height: 100%;
        transform-origin: center center;
        display: grid;
        border-radius: var(--cornerRadius);
        background-color: var(--surface-raised);
        box-shadow: inset 0 0 0 2px var(--surface-inset);
        filter: hue-rotate(var(--hueRotate));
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
        transition: opacity var(--boardFade) ease-in-out;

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
            filter var(--colorIn) ease var(--colorDelay, 0s),
            border-radius var(--tileCorners) var(--shoot-ease);
        will-change: transform;
        background-color: var(--background);
        /* Tile edges often land between pixels, above all while the board is
           scaled. Overlap the neighbors slightly so the dark board behind can't
           show through as thin lines. */
        box-shadow: 0 0 0 1px var(--background);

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
            transition: all var(--tileLock) var(--shoot-ease);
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

    /* Tiles only move on the playing screen. Done here rather than by switching
       the draggables off and on: enabling a whole board takes long enough to
       stall the Play animation. */
    .boardContainer:not(.screen-playing) .swatch {
        pointer-events: none;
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
