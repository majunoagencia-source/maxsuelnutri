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
}

createRoot(document.getElementById("root")!).render(<App />);
