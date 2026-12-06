import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    build: {
        // Apart from public/assets: names here carry a hash, so netlify.toml caches them for a year
        assetsDir: 'build',
        rollupOptions: {
            // Two pages that need bundling; the light case studies in public/ are copied as-is
            input: {
                main: 'index.html',
                cng: 'cng.html',
            },
            output: {
                // Keep the WebGL stack in its own cacheable chunk
                manualChunks(id) {
                    if (/node_modules[\/](three|@react-three|@shadergradient|camera-controls)/.test(id)) return 'three';
                },
            },
        },
    },
});
