import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  if (mode === 'production' && env.VITE_USE_MOCK === 'true') {
    throw new Error(
      'VITE_USE_MOCK=true is forbidden in production builds. Set it to false in .env.production.'
    );
  }
  return { plugins: [react()] };
});
