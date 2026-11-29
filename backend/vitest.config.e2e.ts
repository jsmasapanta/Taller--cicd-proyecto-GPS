import { defineConfig } from 'vitest/config';

// Pruebas e2e: levantan la app completa y necesitan PostgreSQL activo.
export default defineConfig({
  test: {
    include: ['test/**/*.e2e-spec.ts'],
    globals: true,
    fileParallelism: false,
  },
});
