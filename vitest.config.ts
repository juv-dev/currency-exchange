import { configDefaults, defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';

const excludeFolders = [
  'src/assets/**',
  'src/style.css',
  'src/vite-env.d.ts',
];

export default defineConfig({
  plugins: [vue()],
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['test/unit/**/*.{test,spec}.ts'],
    exclude: [...configDefaults.exclude, ...excludeFolders],
    setupFiles: fileURLToPath(new URL('./test/unit/setup.ts', import.meta.url)),
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'json-summary', 'html', 'lcov', 'clover'],
      reportsDirectory: './coverage',
      exclude: [
        'src/main.ts',
        'src/App.vue',
        'src/**/*.d.ts',
      ],
      include: ['src/**/*.{js,ts,vue}'],
      thresholds: {
        lines: 90,
        functions: 90,
        branches: 90,
        statements: 90,
      },
    },
  },
  resolve: {
    alias: {
      '~': fileURLToPath(new URL('./src', import.meta.url)),
    },
    dedupe: ['vue'],
  },
});
