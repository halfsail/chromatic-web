<script>
    import '../global.css';
    import { dev } from '$app/environment';
    import { onMount } from 'svelte';
    import { anim } from '$lib/animations.svelte.js';
    import { curve } from '$lib/utils/curves.js';

    let { children } = $props(); // Svelte 5 syntax

    // Button and hover timings, used all over the CSS. The default hover curve
    // lives in global.css because its shape can't be written as a Bézier.
    $effect.pre(() => {
        const { fast, slow, hoverCurve, customCurve } = anim.interface;
        const { style } = document.documentElement;
        style.setProperty('--fast', `${fast}s`);
        style.setProperty('--slow', `${slow}s`);
        if (hoverCurve === 'custom') style.setProperty('--shoot-ease', curve(customCurve).css);
        else style.removeProperty('--shoot-ease');
    });

    // Debug menu (Cmd+K) in development only. `dev` is replaced with `false`
    // in production builds, so this import is removed and never shipped.
    let DebugMenu = $state(null);
    onMount(async () => {
        if (dev) DebugMenu = (await import('$lib/components/dev/DebugMenu.svelte')).default;
    });
</script>

{@render children()}

{#if DebugMenu}
    <DebugMenu />
{/if}
