import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

const developmentPort = 5177;

export default defineConfig({
  plugins: [sveltekit({ adapter: adapter() })],
  server: { host: '127.0.0.1', port: developmentPort, strictPort: true },
  test: { include: ['src/**/*.test.ts'] }
});
