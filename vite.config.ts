import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import posthog from '@posthog/rollup-plugin';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode}) => {
  // Vite does not put non-VITE_ vars in process.env, so load the upload settings here.
  process.env = {...process.env, ...loadEnv(mode, process.cwd(), '')};
  // The project ID turns the source map upload on; builds without it skip the upload.
  const uploadSourceMaps = Boolean(process.env.POSTHOG_PROJECT_ID);

  return {
    plugins: [
      react(),
      tailwindcss(),
      posthog({
        projectId: process.env.POSTHOG_PROJECT_ID,
        sourcemaps: {
          enabled: uploadSourceMaps,
        },
      }),
    ],
    build: {
      // Emit maps (without a public reference) only when they will be uploaded.
      ...(uploadSourceMaps ? {sourcemap: 'hidden' as const} : {}),
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
