import { defineConfig } from 'vite';

/**
 * Lockbot is a LIBRARY without dependency: Vite builds it in library mode. One ESM bundle, `dist/index.es.js`; the
 * declarations are emitted by `tsc` beside it (`dist/types`, `package.json` → `build`).
 *
 * The bundle is NOT minified: the search function is sent to the workers as its own source text, and it has to stay
 * readable there.
 */
export default defineConfig({
    build: {
        target: 'esnext',
        emptyOutDir: true,
        sourcemap: true,
        minify: false,
        lib: {
            entry: 'src/index.ts',
            formats: ['es'],
            fileName: 'index.es',
        },
    },
});
