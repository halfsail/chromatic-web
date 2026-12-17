<script>
  import { gameStore } from "$lib/state/GameStore.svelte";
  import { DIFFICULTY_LEVELS } from "$lib/utils/puzzle.js";
  import { canVibrate, playFeedback } from "$lib/utils/feedback.js";
  import Dialog from "./Dialog.svelte";
  import HelpDialog from "./HelpDialog.svelte";
  import Switch from "./Switch.svelte";
  import LinkBtn from "../buttons/LinkBtn.svelte";
  import PillBtn from "../buttons/PillBtn.svelte";

  const SIZE_NAMES = { easy: "Small", normal: "Normal", medium: "Medium", hard: "Large" };

  let dialog;
  let help;
  let showVibration = $state(false);

  export function open() {
    showVibration = canVibrate();
    gameStore.pauseTimer(); // the tutorial can be underway behind the menu
    dialog.open();
  }

  // Help takes over from this dialog, so the timer stays paused until it closes.
  let helpOpen = false;
  function openHelp() {
    helpOpen = true;
    dialog.close();
    help.open();
  }
  function onHelpClose() {
    helpOpen = false;
    gameStore.resumeTimer();
  }

  // Turning either one on gives a sample of it.
  async function toggle(key, on) {
    await gameStore.updateSettings({ [key]: on });
    if (on) playFeedback("correct");
  }
</script>

<Dialog bind:this={dialog} label="Settings" onclose={() => helpOpen || gameStore.resumeTimer()}>
  <h2>Settings</h2>

  <fieldset>
    <legend>Puzzle size</legend>
    <div class="sizes">
      {#each Object.entries(DIFFICULTY_LEVELS) as [size, { cols, rows }] (size)}
        <label class="size">
          <input
            type="radio"
            name="puzzleSize"
            value={size}
            checked={gameStore.settings.puzzleSize === size}
            onchange={() => gameStore.setPuzzleSize(size)}
          />
          <span class="name">{SIZE_NAMES[size]}</span>
          <span class="grid">{cols} × {rows}</span>
        </label>
      {/each}
    </div>
    <p class="note">For puzzles you haven't started yet.</p>
  </fieldset>

  <div class="switches">
    <Switch label="Sound" checked={gameStore.settings.soundEnabled} onchange={(on) => toggle("soundEnabled", on)} />
    {#if showVibration}
      <Switch label="Vibration" checked={gameStore.settings.hapticEnabled} onchange={(on) => toggle("hapticEnabled", on)} />
    {/if}
  </div>

  <div class="help">
    <LinkBtn label="How To Play" onclick={openHelp} />
  </div>

  <PillBtn label="Done" width="100%" onclick={() => dialog.close()} />
</Dialog>

<HelpDialog bind:this={help} onclose={onHelpClose} />

<style>
  h2 {
    margin: 0;
    font-size: var(--font-xl);
  }

  fieldset {
    min-width: 0;
    margin: 0;
    padding: 0;
    border: none;
  }

  legend {
    padding: 0;
    margin-bottom: 0.5rem;
    font-weight: 500;
  }

  .sizes {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 4px;
    padding: 4px;
    border-radius: var(--rad-md);
    background: var(--surface-control);
  }

  .size {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 0.5rem 0;
    border-radius: 12px;
    line-height: 1.4;
    cursor: pointer;
    transition: background-color var(--fast) ease;

    &:has(:checked) {
      background: var(--surface-solid);
      color: var(--on-solid);

      .grid {
        color: inherit;
      }
    }
    &:has(:focus-visible) {
      outline: 2px solid var(--text-color-primary);
      outline-offset: 2px;
    }
  }

  /* Covers its label, so it can still be tapped, focused and read out. */
  .size input {
    position: absolute;
    inset: 0;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }

  .name {
    font-size: var(--font-sm);
    font-weight: 500;
  }

  .grid {
    font-size: var(--font-xs);
    color: var(--text-color-secondary);
  }

  .note {
    margin-top: 0.5rem;
    font-size: var(--font-sm);
  }

  .help {
    padding-bottom: 0.5rem;
  }

  @media (hover: hover) {
    .size:not(:has(:checked)):hover {
      background: var(--surface-control-hover);
    }
  }
</style>
