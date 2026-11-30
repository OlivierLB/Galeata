import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { environment: 'jsdom', setupFiles: ['tests/components/setup-language.ts'], include: ['tests/components/**/*.test.tsx'], css: { include: /ui-tokens\.css/ } }, esbuild: { jsx: 'automatic' } });
