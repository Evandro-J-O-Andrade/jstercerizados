import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/__tests__/setup.ts'],
    // Estes contratos usam `node:test`, não Vitest. O wrapper
    // `scripts/run-tests.mjs` os executa com `node --test`; excluí-los daqui
    // evita falsos "No test suite found" sem deixar os testes de fora.
    exclude: [
      '**/node_modules/**',
      '**/node_modules.broken-backup/**',
      '**/dist/**',
      '**/e2e/**',
      '**/.kilo/**',
      '**/.kilo2/**',
      '**/.backup/**',
      '**/.backups/**',
      '**/backups/**',
      '**/extracted_zips/**',
      '**/supabase/**',
      '**/audit/**',
      '**/_work/**',
      '**/js-seo-dinamico/**',
      '**/jse-seo-robusto/**',
      '**/scripts/cms-seo-p0-contract.test.mjs',
      '**/scripts/prerender-public-seo.test.mjs',
      '**/scripts/seo-rebuild-auth.test.mjs',
    ],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
