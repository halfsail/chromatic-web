<script>
  import { gameStore } from "$lib/state/GameStore.svelte";
  import WeekStreak from "../eog/WeekStreak.svelte";
  import LinkBtn from "../buttons/LinkBtn.svelte";
  import HelpContent from "../modals/HelpContent.svelte";

  let helpDialog;
</script>

<section class="startPanel">
  <button class="playBtn" onclick={() => gameStore.play()}>Play</button>

  <WeekStreak />

  <div class="links">
    <LinkBtn label="Play Random Level" onclick={() => gameStore.playRandomLevel()} />
    <LinkBtn label="How To Play" onclick={() => helpDialog.showModal()} />
    <!-- Stats opens in the menu state, which isn't built yet. -->
    <LinkBtn label="Stats" />
  </div>
</section>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<dialog
  bind:this={helpDialog}
  class="help"
  onclick={(e) => e.target === helpDialog && helpDialog.close()}
>
  <div class="helpBody">
    <HelpContent />
    <button class="close" onclick={() => helpDialog.close()}>Got it</button>
  </div>
</dialog>

<style>
  .startPanel {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--boardGaps);
    flex-shrink: 0;
  }

  .playBtn {
    all: unset;
    display: grid;
    place-items: center;
    width: 179px;
    height: 64px;
    border-radius: 68px;
    background: light-dark(var(--grey-9), var(--grey-1));
    color: light-dark(rgb(255 255 255 / 0.9), var(--grey-9));
    font-size: var(--font-xl);
    font-weight: 700;
    line-height: 28px;
    cursor: pointer;
    transition: border-radius var(--slow) var(--shoot-ease), transform var(--fast) ease;

    &:active {
      transform: scale(0.94);
    }
    &:focus-visible {
      outline: 2px solid var(--text-color-primary);
      outline-offset: 3px;
    }
  }

  @media (hover: hover) {
    .playBtn:hover {
      border-radius: var(--rad-lg);
    }
  }

  .links {
    display: flex;
    justify-content: center;
    gap: 2rem;
    opacity: 0.8;
    white-space: nowrap;

    /* LinkBtn's underline, set to the Figma weight */
    :global(button) {
      text-decoration-thickness: 1px;
      text-decoration-color: currentColor;
    }
  }

  .help {
    border: none;
    padding: 0;
    width: min(90vw, 420px);
    max-height: 85dvh;
    border-radius: var(--rad-lg);
    background: var(--surface-raised);
    color: var(--text-color-primary);
    box-shadow: var(--elevation-5);

    &::backdrop {
      background: rgb(0 0 0 / 0.35);
    }
  }

  .helpBody {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding: 1.5rem;

    :global(p) {
      margin-bottom: 0.5rem;
    }
  }

  .close {
    all: unset;
    align-self: stretch;
    text-align: center;
    padding: 0.875rem;
    border-radius: 68px;
    background: light-dark(var(--grey-9), var(--grey-1));
    color: light-dark(var(--grey-0), var(--grey-9));
    font-weight: 600;
    cursor: pointer;
  }
</style>
