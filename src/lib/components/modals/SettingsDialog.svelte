<script>
  import { version } from "$app/environment";
  import { gameStore } from "$lib/state/GameStore.svelte";
  import { DIFFICULTY_LEVELS } from "$lib/utils/puzzle.js";
  import { SIZE_PREVIEWS } from "$lib/utils/sizePreviews.js";
  import { canVibrate, playFeedback } from "$lib/utils/feedback.js";
  import Dialog from "./Dialog.svelte";
  import HelpDialog from "./HelpDialog.svelte";
  import Switch from "./Switch.svelte";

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

<Dialog bind:this={dialog} label="Settings" width="340px" gap="24px" onclose={() => helpOpen || gameStore.resumeTimer()}>
  <h2>Settings</h2>

  <fieldset>
    <legend>Puzzle Size</legend>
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
          <span class="preview">
            <span class="board" style:--cols={cols} style:--rows={rows}>
              {#each SIZE_PREVIEWS[size] as color}
                <span style:background={color}></span>
              {/each}
            </span>
          </span>
          <span class="grid">{cols}×{rows}</span>
        </label>
      {/each}
    </div>
  </fieldset>

  <div class="switches">
    <Switch label="Sound Effects" checked={gameStore.settings.soundEnabled} onchange={(on) => toggle("soundEnabled", on)} />
    {#if showVibration}
      <Switch label="Haptic Feedback" checked={gameStore.settings.hapticEnabled} onchange={(on) => toggle("hapticEnabled", on)} />
    {/if}
    <Switch
      label="Relax Mode"
      description="Remove all stats from game"
      checked={gameStore.settings.relaxedMode}
      onchange={(relaxedMode) => gameStore.updateSettings({ relaxedMode })}
    />
  </div>

  <footer>
    <span class="version">v{version}</span>
    <button onclick={openHelp}>How to play</button>
    <a href="https://feyder.co" target="_blank" rel="noopener">Feyder.co</a>
  </footer>
</Dialog>

<HelpDialog bind:this={help} onclose={onHelpClose} />

<style>
  h2 {
    margin: 0;
    font-family: inherit;
    font-size: var(--font-xl);
    font-weight: 400;
    line-height: 28px;
    letter-spacing: normal;
    text-box-trim: none;
  }

  fieldset {
    min-width: 0;
    margin: 0;
    padding: 0;
    border: none;
  }

  legend {
    padding: 8px 0;
    margin-bottom: 8px;
    line-height: 22px;
    text-box-trim: none;
  }

  .sizes {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 6px;
  }

  .size {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    cursor: pointer;

    &:has(:checked) .preview {
      box-shadow: 0 0 0 2px var(--surface-raised), 0 0 0 4px var(--edge-selected);
    }
    &:has(:focus-visible) .preview {
      outline: 2px solid var(--text-color-primary);
      outline-offset: 6px;
    }
  }

  /* Covers its label, so it can still be tapped, focused and read out. */
  .size input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }

  .preview {
    width: 100%;
    max-width: 64px; /* narrower on small phones */
    padding: 4px;
    border-radius: 8px;
    background: var(--surface-control);
    transition: box-shadow var(--fast) ease, background-color var(--fast) ease;
  }

  .board {
    display: grid;
    grid-template: repeat(var(--rows), minmax(0, 1fr)) / repeat(var(--cols), minmax(0, 1fr));
    aspect-ratio: 56 / 75;
    border-radius: 4px;
    overflow: hidden;
  }

  .grid {
    font-size: var(--font-sm);
    line-height: 20px;
    text-box-trim: none;
    color: var(--text-color-secondary);
  }

  .switches {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  footer {
    display: flex;
    flex-wrap: wrap; /* on small phones */
    align-items: center;
    gap: 1rem;
    margin-bottom: -8px; /* sits a little closer to the edge */
    font-size: var(--font-sm);
    line-height: 17px;
  }

  .version {
    padding: 8px 10px;
    border-radius: 27px;
    background: var(--surface-control);
    font-weight: 500;
    text-box-trim: trim-both;
    /*text-box-edge: alphabetic;*/
    color: var(--text-color-tile);
  }

  footer button {
    all: unset;
    cursor: pointer;
  }

  a,
  footer button {
    color: inherit;
    text-decoration: underline;
    text-underline-offset: 2px;
    position: relative;

    /* Easier to tap: 45px tall, without moving anything */
    &::before {
      content: "";
      position: absolute;
      inset: -14px -8px;
    }
    &:focus-visible {
      outline: 2px solid var(--text-color-primary);
      outline-offset: 2px;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    .size:not(:has(:checked)):hover .preview {
      background: var(--surface-control-hover);
    }
  }
</style>
