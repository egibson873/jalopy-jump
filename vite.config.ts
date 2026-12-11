import { defineConfig } from 'vite';

// base './' keeps asset paths relative so the build also works inside Capacitor (iOS/Android).
export default defineConfig({
  base: './',
  server: { host: true },
});
