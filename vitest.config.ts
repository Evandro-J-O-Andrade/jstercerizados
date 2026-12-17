import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/__tests__/setup.ts'],
    // `js-seo-dinamico` e `jse-seo-robusto` são harnesses legados escritos em
    // `node:test` (não Vitest) e ficam fora do Git. O sufixo `.test.mjs` fazia o
    // Vitest carregá-los e falhar com "No test suite found in file", mascarando
    // regressões reais da suíte. Excluídos do glob; continuam rodando pelo
    // runner `node --test` de cada pasta.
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
    ],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
