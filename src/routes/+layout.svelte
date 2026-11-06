<script>
    import '../global.css';
    import { dev } from '$app/environment';
    import { onMount } from 'svelte';

    let { children } = $props(); // Svelte 5 syntax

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
