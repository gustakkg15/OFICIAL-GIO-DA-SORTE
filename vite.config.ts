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

export default defineConfig(() => {
  return {
    plugins: [
      disableViteHmrClientWebSocket(),
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.ico',
          'apple-touch-icon.png',
          'assets/aistudio/Logo__G__neon_com_trevo_verde_a2633fdd.png',
        ],
        manifest: {
          id: '/',
          name: 'GIO DA SORTE',
          short_name: 'GIO DA SORTE',
          description: 'GIO DA SORTE - Sistema de sorteio proporcional por moedas e bilhetes da sorte com roleta e animações.',
          theme_color: '#020617',
          background_color: '#020617',
          display: 'standalone',
          orientation: 'portrait-primary',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          navigateFallbackDenylist: [/^\/api/, /googleapis\.com/],
        },
        devOptions: {
          enabled: false,
          type: 'module',
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: false as const,
      ws: false as const,
      watch: null,
    },
  };
});
