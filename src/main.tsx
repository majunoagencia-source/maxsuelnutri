import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Force SW update & cache clear on load to fix white-screen PWA issues
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.getRegistrations().then(async (registrations) => {
    for (const reg of registrations) {
      await reg.update().catch(() => {});
      if (reg.waiting) {
        reg.waiting.postMessage({ type: "SKIP_WAITING" });
      }
    }
  });

  // Clear all old caches on startup
  caches.keys().then((names) => {
    for (const name of names) {
      if (name.includes("workbox") || name.includes("pwa-icons")) {
        caches.delete(name);
      }
    }
  });
}

createRoot(document.getElementById("root")!).render(<App />);
