import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

/**
 * Vite 8's client.mjs (@vite/client) unconditionally calls transport.connect()
 * and opens a WebSocket to port 24678 in middlewareMode even when server.hmr is false.
 * In Cloud Run / AI Studio preview iframes, that WebSocket closes immediately and
 * throws an unhandled rejection at @vite/client:225:39 ("WebSocket closed without opened.").
 * This plugin neutralizes the HMR WebSocket transport in @vite/client while keeping
 * all module/CSS helpers (updateStyle, removeStyle, createHotContext, etc.) intact.
 */
function disableViteHmrClientWebSocket(): Plugin {
  return {
    name: 'gio:disable-vite-hmr-client-ws',
    enforce: 'post',
    transform(code, id) {
      if (id.includes('vite/dist/client/client.mjs') || id.includes('vite/dist/client/bundledDevClient.mjs')) {
        return code
          .replace(
            /transport\.connect\(createHMRHandler\(handleMessage\)\);/g,
            '/* HMR WebSocket transport disabled in preview */'
          )
          .replace(
            /reject\(\/\*\s*@__PURE__\s*\*\/\s*new Error\("WebSocket closed without opened\."\)\);/g,
            'resolve();'
          )
          .replace(
            /else throw new SendBeforeConnectError\("send was called before connect"\);/g,
            'else return;'
          )
          .replace(
            /else throw new SendBeforeConnectError\("invoke was called before connect"\);/g,
            'else return undefined;'
          );
      }
      return null;
    },
  };
}

function resolveBasePath(command: 'serve' | 'build'): string {
  const raw = process.env.VITE_BASE_PATH?.trim();
  if (raw) {
    if (raw === './' || raw === '.') return './';
    const withLeading = raw.startsWith('/') ? raw : `/${raw}`;
    return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
  }
  return command === 'build' ? './' : '/';
}

export default defineConfig(({ command }) => {
  const base = resolveBasePath(command);

  return {
    base,
    plugins: [
      disableViteHmrClientWebSocket(),
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.ico',
          'apple-touch-icon.png',
          'og-image.jpg',
          'assets/aistudio/Logo__G__neon_com_trevo_verde_a2633fdd.png',
        ],
        manifest: {
          id: base,
          name: 'GIO DA SORTE',
          short_name: 'GIO DA SORTE',
          description: 'GIO DA SORTE - Sistema de sorteio proporcional por moedas e bilhetes da sorte com roleta e animações.',
          theme_color: '#020617',
          background_color: '#020617',
          display: 'standalone',
          orientation: 'portrait-primary',
          start_url: base,
          scope: base,
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          navigateFallbackDenylist: [
            /^\/api/,
            /^\/robots\.txt$/,
            /^\/sitemap\.xml$/,
            /^\/llms\.txt$/,
            /googleapis\.com/,
          ],
        },
        devOptions: {
          enabled: false,
          type: 'module',
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                priority: 30,
              },
              {
                name: 'vendor-firebase',
                test: /[\\/]node_modules[\\/](firebase|@firebase)[\\/]/,
                priority: 25,
              },
              {
                name: 'vendor-motion',
                test: /[\\/]node_modules[\\/](motion|motion-dom|motion-utils)[\\/]/,
                priority: 20,
              },
            ],
          },
        },
      },
    },
    server: {
      hmr: false as const,
      ws: false as const,
      watch: null,
    },
  };
});
