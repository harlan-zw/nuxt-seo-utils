import { defineConfig, defineProject } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    reporters: 'dot',
    projects: [
      defineProject({
        define: { 'import.meta.prerender': true },
        test: {
          name: 'prerender',
          include: ['./test/prerender/**/*.test.ts'],
        },
      }),
      defineProject({
        define: { 'import.meta.server': true },
        test: {
          name: 'unit-server',
          include: ['./test/unit/**/*.server.test.ts'],
        },
      }),
      defineProject({
        define: { 'import.meta.dev': true },
        test: {
          name: 'unit-dev',
          include: ['./test/unit/**/*.dev.test.ts'],
        },
      }),
      defineProject({
        test: {
          name: 'unit',
          include: [
            './test/unit/**/*.test.ts',
            './src/**/*.test.ts',
            './devtools/lib/**/*.test.ts',
          ],
          exclude: ['./test/unit/**/*.server.test.ts', './test/unit/**/*.dev.test.ts'],
        },
      }),
      defineProject({
        test: {
          name: 'e2e',
          // E2E files build the same Nuxt fixture and share its .nuxt directory.
          fileParallelism: false,
          include: [
            './test/e2e/**/*.test.ts',
          ],
        },
      }),
    ],
  },
})
