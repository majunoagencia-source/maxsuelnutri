import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw, X } from "lucide-react";

const PWAUpdatePrompt = () => {
  const [showUpdate, setShowUpdate] = useState(false);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    const SW_VERSION_KEY = "elo-nutri-sw-version";
    const CURRENT_VERSION = "v4";
    const previousVersion = localStorage.getItem(SW_VERSION_KEY);
    const isFirstVisit = !previousVersion;

    // Always update to current version
    localStorage.setItem(SW_VERSION_KEY, CURRENT_VERSION);

    // If first visit ever, or same version — don't show update prompt
    // Only show if there was a previous version AND it's different
    const shouldShowOnUpdate = !isFirstVisit && previousVersion !== CURRENT_VERSION;

    const handleControllerChange = () => {
      if (shouldShowOnUpdate) {
        setShowUpdate(true);
      }
    };

    const checkForUpdates = async () => {
      try {
        const reg = await navigator.serviceWorker.ready;
        setRegistration(reg);

        // Clean old caches from previous versions
        if (shouldShowOnUpdate) {
          const cacheNames = await caches.keys();
          for (const name of cacheNames) {
            if (name.includes("pwa-icons") && !name.includes(CURRENT_VERSION)) {
              await caches.delete(name);
            }
          }
        }

        reg.addEventListener("updatefound", () => {
          const newWorker = reg.installing;
          if (!newWorker) return;

          newWorker.addEventListener("statechange", () => {
            if (newWorker.state === "installed" && navigator.serviceWorker.controller && shouldShowOnUpdate) {
              setShowUpdate(true);
            }
          });
        });

        setInterval(() => {
          reg.update();
        }, 30 * 60 * 1000);
      } catch (err) {
        console.log("SW registration error:", err);
      }
    };

    navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange);
    checkForUpdates();

    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange);
    };
  }, []);

  const handleUpdate = () => {
    if (registration?.waiting) {
      registration.waiting.postMessage({ type: "SKIP_WAITING" });
    }
    window.location.reload();
  };

  if (!showUpdate) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 z-50 animate-in slide-in-from-bottom-4 duration-300 md:left-auto md:right-6 md:max-w-sm">
      <div className="bg-primary text-primary-foreground rounded-xl shadow-lg p-4 flex items-center gap-3">
        <RefreshCw className="w-5 h-5 shrink-0 animate-spin" style={{ animationDuration: "3s" }} />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold">Nova versão disponível!</p>
          <p className="text-xs opacity-90">Toque para atualizar o app.</p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          onClick={handleUpdate}
          className="shrink-0 text-xs"
        >
          Atualizar
        </Button>
        <button onClick={() => setShowUpdate(false)} className="shrink-0 opacity-70 hover:opacity-100">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default PWAUpdatePrompt;
