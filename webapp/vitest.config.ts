import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

const SLOW_RUNNER_TEST_TIMEOUT_MS = 20_000

export default defineConfig((env) =>
  mergeConfig(viteConfig(env), {
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      testTimeout: SLOW_RUNNER_TEST_TIMEOUT_MS,
    },
  }),
)
