import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";

// Cache version — bump to force icon refresh on all clients
const CACHE_VERSION = "v3";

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
      registerType: "autoUpdate",
      includeAssets: [
        "favicon.ico",
        "favicon.png",
        "apple-touch-icon.png",
        "pwa-icon-192.png",
        "pwa-icon-512.png",
      ],
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        navigateFallbackDenylist: [/^\/~oauth/],
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        // Clean old precaches on update
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // Cache-bust all icon files with NetworkFirst
            urlPattern: /\/(pwa-icon-192|pwa-icon-512|apple-touch-icon|favicon)\.png/,
            handler: "NetworkFirst",
            options: {
              cacheName: `pwa-icons-${CACHE_VERSION}`,
              expiration: { maxAgeSeconds: 60 * 15 },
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
        start_url: "/?v=3",
        icons: [
          {
            src: "pwa-icon-192.png?v=3",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "pwa-icon-512.png?v=3",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "pwa-icon-512.png?v=3",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
          {
            src: "apple-touch-icon.png?v=3",
            sizes: "180x180",
            type: "image/png",
            purpose: "any",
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
