import adapter from '@sveltejs/adapter-node'
import { sveltekit } from '@sveltejs/kit/vite'
import { defineConfig } from 'vitest/config'
import { recipeImageStorageExtension } from './src/lib/recipes/images.ts'

const developmentPort = 5177

export default defineConfig({
  plugins: [sveltekit({ adapter: adapter() })],
  server: {
    host: '127.0.0.1',
    port: developmentPort,
    strictPort: true,
    fs: {
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem,key,p12,pfx,cer,der}',
        '.npmrc',
        '.yarnrc.yml',
        '**/.git/**',
        `**/*${recipeImageStorageExtension}`,
      ],
    },
  },
  test: { include: ['src/**/*.test.ts'] },
})
