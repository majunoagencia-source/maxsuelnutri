import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Register SW via vite-plugin-pwa virtual module (prompt mode)
// The PWAUpdatePrompt component handles the UX for updates
import { registerSW } from "virtual:pwa-register";

// Register the service worker — do NOT auto-reload, let PWAUpdatePrompt handle it
const updateSW = registerSW({
  onNeedRefresh() {
    // Dispatch custom event so PWAUpdatePrompt can show the banner
    window.dispatchEvent(new CustomEvent("sw-update-available"));
  },
  onOfflineReady() {
    console.log("[SW] App ready for offline use");
  },
  onRegisteredSW(swUrl, registration) {
    // Check for updates every 30 minutes
    if (registration) {
      setInterval(() => {
        registration.update();
      }, 30 * 60 * 1000);
    }
  },
  onRegisterError(error) {
    console.error("[SW] Registration failed:", error);
  },
});

// Expose updateSW globally so PWAUpdatePrompt can trigger it
(window as any).__pwaUpdateSW = updateSW;

createRoot(document.getElementById("root")!).render(<App />);
