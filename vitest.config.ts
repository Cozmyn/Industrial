import {defineConfig} from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['apps/**/*.test.{ts,tsx}', 'packages/**/*.test.{ts,tsx}', 'simulator/**/*.test.{ts,tsx}', 'tests/unit/**/*.test.{ts,tsx}'],
    // Browser suites run with Playwright, after the Compose services start.
    exclude: ['**/node_modules/**', '**/dist/**', 'tests/e2e/**'],
  },
});
