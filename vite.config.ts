import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    VitePWA({
      registerType: "prompt",
      includeAssets: [
        "favicon.ico",
        "favicon.png",
        "apple-touch-icon.png",
        "pwa-icon-192.png",
        "pwa-icon-512.png",
      ],
      workbox: {
        // Do NOT use skipWaiting/clientsClaim here — let the app control activation
        // to prevent race conditions where new SW deletes old assets while page uses them
        cleanupOutdatedCaches: true,
        navigateFallbackDenylist: [/^\/~oauth/],
        // Only precache essential app shell files, not all images
        globPatterns: ["**/*.{js,css,html,ico,svg,woff2}"],
        // Increase limit slightly for JS bundles
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        runtimeCaching: [
          {
            // Cache PNG images at runtime with StaleWhileRevalidate
            urlPattern: /\.png$/,
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "images-cache",
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24 * 7, // 7 days
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      manifest: {
        name: "Elo Nutri - Saúde & Bem-estar",
        short_name: "Elo Nutri",
        description: "Acompanhe sua saúde, hábitos e evolução corporal",
        theme_color: "#3a9e7e",
        background_color: "#f5faf8",
        display: "standalone",
        orientation: "portrait",
        scope: "/",
        start_url: "/",
        icons: [
          {
            src: "pwa-icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "pwa-icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "pwa-icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
