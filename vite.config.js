import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { dialkit } from 'dialkit/vite';

export default defineConfig({
	// dialkit() lets the animation panel save to the source, in dev only
	plugins: [sveltekit(), dialkit()],
});
