import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Download, Smartphone, Share, Plus, MoreVertical, ChevronRight } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const Install = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent);
    setIsIOS(isIOSDevice);

    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") setIsInstalled(true);
    setDeferredPrompt(null);
  };

  if (isInstalled) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <Card className="max-w-md w-full text-center">
          <CardContent className="pt-8 pb-8 space-y-4">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
              <Smartphone className="w-8 h-8 text-primary" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">App instalado! ✅</h1>
            <p className="text-muted-foreground">
              O Elo Nutri já está na sua tela inicial. Abra pelo ícone do app!
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <Card className="max-w-md w-full">
        <CardContent className="pt-8 pb-8 space-y-6">
          <div className="text-center space-y-3">
            <div className="w-20 h-20 rounded-2xl overflow-hidden mx-auto shadow-lg">
              <img src="/pwa-icon-512.png" alt="Elo Nutri" className="w-full h-full object-cover" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">Instalar Elo Nutri</h1>
            <p className="text-muted-foreground">
              Instale o app na tela do seu celular para acesso rápido!
            </p>
          </div>

          {deferredPrompt ? (
            <Button onClick={handleInstall} className="w-full gap-2" size="lg">
              <Download className="w-5 h-5" />
              Instalar agora
            </Button>
          ) : isIOS ? (
            <div className="space-y-4">
              <p className="text-sm font-medium text-foreground text-center">
                Para instalar no iPhone/iPad:
              </p>
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <Share className="w-4 h-4 text-primary" />
                  </div>
                  <span className="text-sm text-foreground">
                    Toque no botão <strong>Compartilhar</strong> do Safari
                  </span>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <Plus className="w-4 h-4 text-primary" />
                  </div>
                  <span className="text-sm text-foreground">
                    Selecione <strong>"Adicionar à Tela de Início"</strong>
                  </span>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <ChevronRight className="w-4 h-4 text-primary" />
                  </div>
                  <span className="text-sm text-foreground">
                    Toque em <strong>"Adicionar"</strong> para confirmar
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm font-medium text-foreground text-center">
                Para instalar no Android:
              </p>
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <MoreVertical className="w-4 h-4 text-primary" />
                  </div>
                  <span className="text-sm text-foreground">
                    Toque no menu <strong>⋮</strong> do navegador
                  </span>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <Download className="w-4 h-4 text-primary" />
                  </div>
                  <span className="text-sm text-foreground">
                    Selecione <strong>"Instalar app"</strong> ou <strong>"Adicionar à tela inicial"</strong>
                  </span>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Install;
