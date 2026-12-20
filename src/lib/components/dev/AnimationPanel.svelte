<script>
  // Dev-only DialKit panel for tuning the values in $lib/animations.svelte.js.
  // Opened from the debug menu. Closing it goes back to the values in the code;
  // tuned values are remembered and return when it's reopened.
  import { onDestroy, tick } from "svelte";
  import { gsap } from "gsap";
  import { createDialKit, DialRoot } from "dialkit/svelte";
  import { gameStore } from "$lib/state/GameStore.svelte";
  import { addDays } from "$lib/utils/days.js";
  import { dials, tune } from "$lib/animations.svelte.js";

  // NewBoard listens for these and plays the move without changing the puzzle.
  const onBoard = (name) => window.dispatchEvent(new CustomEvent("debug:animate", { detail: name }));

  async function showStart() {
    if (gameStore.screen === "start") return;
    // A won puzzle has no start screen, so restart it. The win stays in history.
    if (gameStore.screen === "win") await gameStore.retryLevel();
    await gameStore.backToStart();
    await tick();
  }

  let replayTimer;
  const replays = {
    async startToPlay() {
      clearTimeout(replayTimer);
      await showStart();
      // Let the start screen settle first, so Play animates from rest.
      replayTimer = setTimeout(() => gameStore.play(), 1000 / playback.speed);
    },
    backToStart: showStart,
    // Back and forth between today and yesterday, played or not.
    switchDay: () => {
      const { selectedDay, today } = gameStore;
      return gameStore.selectDay(selectedDay === today ? addDays(today, -1) : today);
    },
    swap: () => onBoard("swap"),
    hint: () => onBoard("hint"),
    settle: () => onBoard("settle"),
  };

  const playback = createDialKit(
    "Replay",
    {
      speed: [1, 0.05, 1, 0.05],
      startToPlay: { type: "action", label: "Start → playing" },
      backToStart: { type: "action", label: "Back to start" },
      switchDay: { type: "action", label: "Switch day" },
      swap: { type: "action", label: "Swap" },
      hint: { type: "action", label: "Hint" },
      settle: { type: "action", label: "Settle pop" },
    },
    { id: "animation-replay", onAction: (name) => replays[name]?.() },
  );

  const values = createDialKit("Animations", dials, { id: "animations", persist: true });

  $effect(() => {
    tune({ ...values });
  });

  // Slow motion. GSAP has its own clock; CSS and Svelte transitions are set one
  // by one as they appear.
  $effect(() => {
    const { speed } = playback;
    gsap.globalTimeline.timeScale(speed);
    if (speed === 1) return;
    let frame;
    const slow = (rate) => {
      for (const a of document.getAnimations()) {
        // leave DialKit's own interface at full speed
        if (a.effect?.target?.closest("main, dialog") && a.playbackRate !== rate) a.playbackRate = rate;
      }
    };
    const loop = () => {
      slow(speed);
      frame = requestAnimationFrame(loop);
    };
    loop();
    return () => {
      cancelAnimationFrame(frame);
      slow(1);
    };
  });

  onDestroy(() => {
    clearTimeout(replayTimer);
    gsap.globalTimeline.timeScale(1);
    tune();
  });
</script>

<DialRoot theme="system" defaultOpen />
