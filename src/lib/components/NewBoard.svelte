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
    import { drawGradient } from "$lib/utils/gradient.js";
    import { playFeedback } from "$lib/utils/feedback.js";
    import { cardToBack, cardToTop } from "$lib/utils/transitions.js";
    import GameControls from "./GameControls.svelte";
    import FirstGoal from "./start/FirstGoal.svelte";
    import lockIcon from "$lib/assets/icons/lock.svg";

    let itemElements = $state([]);
    let boardElement;
    let slot;
    let card;
    let container;
    let glow;
    let reveal;

    // Off the playing screen the board is the playing board scaled down as a whole,
    // so it keeps its proportions and changing screens only has to scale it. It's
    // always laid out at its playing size, and scales from its top edge to fill
    // `slot`, which is the same on the start and win screens.
    function fit() {
        if (gameStore.screen === "playing" || slot.classList.contains("leaving")) return;
        const main = slot.parentElement;
        const { paddingBottom, rowGap } = getComputedStyle(main);
        const bottom = main.getBoundingClientRect().bottom - parseFloat(paddingBottom);
        // Space for the board and the controls below it while playing.
        slot.style.setProperty("--room", `${bottom - slot.getBoundingClientRect().top - parseFloat(rowGap)}px`);
        slot.style.setProperty("--scale", Math.max(slot.getBoundingClientRect().height / container.offsetHeight, 0.1));
    }

    $effect(() => {
        const observer = new ResizeObserver(fit);
        observer.observe(slot);
        observer.observe(slot.parentElement);
        return () => observer.disconnect();
    });

    // How the board looks right now, mid-animation included.
    const pose = () => ({
        scale: new DOMMatrix(getComputedStyle(container).transform).a,
        angle: parseFloat(getComputedStyle(card).rotate) || 0,
    });

    // Animate between screens: note how the board looks before the DOM updates,
    // then move from there. Interrupting picks up mid-way.
    let before;
    let lastScreen;
    let moves = [];
    $effect.pre(() => {
        gameStore.screen;
        before = container && pose();
    });
    $effect(() => {
        const { screen } = gameStore;
        const isNew = !lastScreen;
        lastScreen = screen;
        for (const move of moves) move.cancel(); // so the board is measured where it settles
        moves = [];
        untrack(fit);
        if (isNew) return untrack(joinDeck);
        if (!before || prefersReducedMotion.current) return;
        const after = pose();
        const { ms, css } = untrack(() => curve(anim.screenChange.curve));
        const timing = { duration: ms, easing: css };
        moves = [
            container.animate({ transform: [before, after].map(({ scale }) => `scale(${scale})`) }, timing),
            card.animate({ rotate: [before, after].map(({ angle }) => `${angle}deg`) }, timing),
        ];
    });

    // Switching days replaces this whole component, so for a moment there are two
    // boards: this one leaving and its replacement. See cardToBack().
    // Random levels sit at the end of the day list, under the countdown.
    const place = () => (gameStore.isRandom ? "random" : gameStore.selectedDay); // letters sort after dates
    const day = untrack(place);
    const skipsDeck = () => prefersReducedMotion.current || gameStore.screen === "playing" || slot.classList.contains("screen-playing");

    const restAngle = (screen) => (screen === "win" ? anim.winCard.tilt : 0);

    // Runs just before the new board is added: take this one out of the layout,
    // pinned where it is. Its glow uses page-wide colors, so keep a copy.
    function pinSlot() {
        const { offsetTop: top, offsetLeft: left, offsetWidth: width, offsetHeight: height } = slot;
        glow.style.backgroundImage = getComputedStyle(glow).backgroundImage;
        slot.classList.add("leaving");
        Object.assign(slot.style, { top: `${top}px`, left: `${left}px`, width: `${width}px`, height: `${height}px` });
    }

    function leaveDeck() {
        if (skipsDeck()) return { duration: 0 };
        const { duration, at } = cardToBack({
            // Days run left to right, so a later one pushes this card to the left.
            direction: place() > day ? -1 : 1,
            width: container.offsetWidth * pose().scale,
            from: restAngle(lastScreen),
            to: restAngle(gameStore.screen),
        });
        return { duration, css: (t, u) => at(u * duration) };
    }

    function joinDeck() {
        const old = [...slot.parentElement.querySelectorAll(".slot.leaving")].at(-1); // the latest, if days are switched quickly
        if (!old || skipsDeck() || old.classList.contains("screen-playing")) return;
        const { duration, keyframes } = cardToTop({
            from: restAngle(old.classList.contains("screen-win") ? "win" : "start"),
            to: restAngle(gameStore.screen),
        });
        moves = [card.animate(keyframes, { duration })];
    }

    // Tap to swap: the position of the tile picked first, waiting for a second.
    const TAP_SLOP = 10; // px a finger can wander and still count as a tap
    let selected = $state(null);

    // Going back to the day list drops the selection.
    $effect(() => {
        if (gameStore.screen !== "playing") selected = null;
    });

    // Pick a tile up, put it back down, or swap it with the one already picked.
    // `quiet` skips the pick-up sound, for a tap that already made it.
    function tap(pos, { quiet = false } = {}) {
        itemElements[pos].style.zIndex = ""; // Draggable raises every tile it presses
        if (isLocked(pos)) return;
        if (selected === null) {
            selected = pos;
            if (!quiet) playFeedback("pickUp");
        } else if (selected === pos) {
            selected = null;
        } else {
            swapColors(selected, pos, { lifted: anim.select.scale });
        }
    }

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
        drawGradient(reveal, gameStore.puzzleState, 341); // ahead of time, so a win only has to fade it in
        didWin(); // solved, but closed before the win was recorded
        gsap.registerPlugin(Draggable);

        const instances = Draggable.create(itemElements, {
            type: "x,y",
            bounds: boardElement,
            edgeResistance: 0.65,
            onClick() {
                tap(Number(this.target.dataset.position));
            },
            onDragStart() {
                if (isLocked(Number(this.target.dataset.position))) return;
                this.target._arc?.kill(); // grabbed mid-swap: stop its arc
                this.target.classList.add("dragging");
                playFeedback("pickUp");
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
                    if (Math.hypot(drop.x, drop.y) < TAP_SLOP) return tap(from, { quiet: true });
                    selected = null;
                    if (reduceMotion()) return; // it's already back
                    const { seconds, ease } = curve(anim.drag.missedDrop);
                    gsap.fromTo(
                        this.target,
                        { ...drop, scale: lifted ? anim.drag.scale : 1 },
                        { x: 0, y: 0, scale: 1, duration: seconds, ease, overwrite: true },
                    );
                    return;
                }
                swapColors(from, Number(targetEl.dataset.position), { drop, lifted: lifted && anim.drag.scale });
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
    // from where it was released. `lifted` is the scale of a tile that was picked
    // up, by dragging or tapping, so it shrinks from there. `hint` adds a lift for programmatic swaps.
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

        // Either tile may still be on its way from an earlier swap, so start from
        // where it is now. (A dragged one is already back in its slot; see `drop`.)
        const [atA, atB] = [a, b].map((el) => ({
            x: gsap.getProperty(el, "x"),
            y: gsap.getProperty(el, "y"),
            scale: gsap.getProperty(el, "scaleX"),
        }));
        const dx = a.offsetLeft - b.offsetLeft;
        const dy = a.offsetTop - b.offsetTop;
        const { seconds, ease } = curve(hint ? anim.hint.curve : anim.swap.curve);
        const tween = { duration: seconds, ease };

        // `to` now shows the color that came from `from` (the dragged one). It
        // starts where it was dropped, usually close by, so its arc is small.
        arcHome(b, { x: dx + atA.x + drop.x, y: dy + atA.y + drop.y }, { ...tween, fromScale: hint ? anim.hint.startScale : lifted || atA.scale, zIndex: 30 });
        // The displaced color makes the long trip back, hopping slightly as it goes.
        arcHome(a, { x: atB.x - dx, y: atB.y - dy }, { ...tween, fromScale: hint ? anim.hint.startScale : atB.scale, lift: anim.swap.lift, zIndex: 20 });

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
        selected = null; // however the swap was made
        const grid = [...gameStore.puzzleState.scramble];
        [grid[from], grid[to]] = [grid[to], grid[from]];

        // check against the NEW grid
        const locks = new Set(gameStore.puzzleState.lockedIndexes);
        if (grid[from] === from) locks.add(from);
        if (grid[to] === to) locks.add(to);
        const placed = locks.size > gameStore.puzzleState.lockedIndexes.length;
        const solved = grid.every((tile, i) => tile === i);

        // applyScramble updates state synchronously, then persists
        const saved = gameStore.applyScramble(grid, [...locks].sort((a, b) => a - b), { hint: animation.hint });
        animateSwap(from, to, animation);
        playFeedback(solved ? "win" : placed ? "correct" : "swap");
        const timeMs = gameStore.elapsedMs;
        await saved;
        if (!solved) return;
        // Let the last tile land and pop before the win screen takes over.
        if (!reduceMotion()) {
            const { seconds } = curve(animation.hint ? anim.hint.curve : anim.swap.curve);
            await new Promise((done) => setTimeout(done, (seconds + anim.settle.duration * 2) * 1000));
        }
        await didWin(timeMs);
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

async function didWin(timeMs) {
    const scramble = gameStore.puzzleState.scramble;
    const isComplete = scramble.every((tile, index) => tile === index);
    if (isComplete) {
        await gameStore.recordGameCompletion({ won: true, timeMs });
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
    style:--winTilt="{anim.winCard.tilt}deg"
    style:--glow={anim.winCard.glow}
    bind:this={slot}
>
<div class="glow" bind:this={glow}></div>
<div class="card" bind:this={card} out:leaveDeck onoutrostart={pinSlot}>
<section
    bind:this={container}
    class:complete={gameStore.isWon}
    class:mystery={gameStore.isRandom && gameStore.puzzleState.moves === 0}
    class="boardContainer screen-{gameStore.screen}"
    style="--colSize: {gameStore.puzzleState.cols}; --rowSize: {gameStore.puzzleState.rows};"
    style:--colorIn="{anim.colorIn.duration}s"
    style:--tileCorners="{anim.tile.corners}s"
    style:--selectedScale={anim.select.scale}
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
                class:selected={selected === i}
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
    <canvas class="reveal" bind:this={reveal}></canvas>
</section>
</div>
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

    /* The start and win screens share one size and place. The custom properties are
       measured in fit(). The large flex-grow has the board take its full size
       before the panel below gets any spare room. */
    .slot:not(.screen-playing) {
        --playingHeight: min(var(--maxHeight), var(--room, 100vh) - var(--controlsHeight));
        flex-grow: 1000;
        max-height: calc(var(--playingHeight) * var(--boardScale));

        .boardContainer {
            height: var(--playingHeight);
            transform: scale(var(--scale, 1));
            --shadow: rgb(0 0 0 / 0.18);
        }
    }

    /* Set by pinSlot() on a board being replaced. */
    :global(.slot.leaving) {
        position: absolute;
        max-width: none;
        max-height: none;
        margin: 0;
        pointer-events: none;

        :global(> .card) {
            z-index: 2; /* on top from the first frame, before the animation starts */
        }
    }

    /* Exactly the board as it appears, so it turns around its center. */
    .card {
        position: relative;
        width: 100%;
        height: 100%;
    }
    .screen-win .card {
        rotate: var(--winTilt);
    }

    /* The puzzle's colors, blurred out behind the card and the header. */
    .glow {
        position: absolute;
        z-index: -1;
        inset-block: -3.5%;
        left: 50%;
        width: calc(100% * var(--scale, 1) * 1.07);
        translate: -50% 0;
        rotate: var(--winTilt);
        border-radius: var(--rad-board);
        background: var(--levelGradient), var(--color2);
        filter: blur(50px);
        opacity: 0;
        transition: opacity 400ms ease;
        pointer-events: none;
    }
    .slot.screen-win:not(:global(.leaving)) .glow {
        opacity: var(--glow);

        @starting-style {
            opacity: 0;
        }
    }

    .boardContainer {
        --cornerRadius: var(--rad-board);
        position: relative;
        width: 100%;
        height: 100%;
        transform-origin: top center;
        display: grid;
        border-radius: var(--cornerRadius);
        background-color: var(--surface-raised);
        box-shadow: 0 13px 31px var(--shadow, transparent), inset 0 0 0 2px var(--surface-inset);
        transition: box-shadow 300ms ease;
    }

    .boardContainer.complete {
        overflow: hidden;
        .board {
            pointer-events: none;
            visibility: hidden; /* once the gradient has covered it */
            transition: visibility 0s var(--boardFade);
        }
        .reveal {
            opacity: 1;
        }
        .swatch .lock {
            opacity: 0; /* gone early, so they don't linger over the gradient */
        }
    }

    .board {
        display: grid;
        grid-template-columns: repeat(var(--colSize), 1fr);
        grid-template-rows: repeat(var(--rowSize), 1fr);
        grid-column: 1/-1;
        grid-row: 1/-1;
        border-radius: var(--cornerRadius);
    }

    /* The solved gradient, fading in over the tiles on a win. It's blended from
       their own colors, so the edges between them seem to melt away. */
    .reveal {
        position: absolute;
        z-index: 40; /* above any tile still raised */
        inset: 0;
        width: 100%;
        height: 100%;
        border-radius: var(--cornerRadius);
        opacity: 0;
        pointer-events: none;
        will-change: opacity;
        transition: opacity var(--boardFade) ease-in-out;
    }

    .swatch {
        display: grid;
        place-items: center;
        position: relative;
        transform-origin: center center;
        transition:
            scale var(--fast) ease,
            /* each tile colors in after its own random delay */
            filter var(--colorIn) ease var(--colorDelay, 0s),
            border-radius var(--tileCorners) var(--ease-out);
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
            transition: opacity var(--tileLock) var(--ease-out), transform var(--tileLock) var(--ease-out);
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
    .screen-start .swatch {
        transition-delay: 0s; /* going back, they all fade at once */
    }
    .screen-start .swatch:not(.locked) {
        filter: grayscale(1) contrast(0.25) brightness(1.54);
    }

    /* A random level gives nothing away until it's played. */
    .screen-start.mystery .swatch {
        filter: grayscale(1) contrast(0.25) brightness(1.54);

        .lock {
            opacity: 0;
            transform: scale(0.5);
        }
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

    /* Tapped, and waiting for a second tile. `scale` rather than transform,
       which GSAP is in charge of. */
    .swatch.selected {
        z-index: 15;
        scale: var(--selectedScale);
        border-radius: 10px;
    }

    /* Its ring fades in as the tile grows, and goes at once when it's swapped. */
    .swatch::after {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: inherit;
        box-shadow: 0 0 0 3px white, 0 4px 14px 3px rgb(0 0 0 / 0.35);
        opacity: 0;
        pointer-events: none;
    }
    .swatch.selected::after {
        opacity: 1;
        transition: opacity var(--fast) ease;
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

    @media (hover: hover) and (pointer: fine) {
        .screen-playing .swatch:not(.locked):hover {
            z-index: 10;
            border: 1px solid rgba(0, 0, 0, 0.35);
        }

        .swatch.locked:hover .lock {
            transform: scale(1.2);
        }
    }
</style>
