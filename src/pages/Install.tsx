import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Download, Smartphone, Share, Plus, MoreVertical, ChevronRight, Check, ExternalLink, MessageCircle, Copy } from "lucide-react";
import { toast } from "sonner";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const Install = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [copied, setCopied] = useState(false);

  const installUrl = window.location.origin + "/install";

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

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(installUrl);
      setCopied(true);
      toast.success("Link copiado!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Não foi possível copiar");
    }
  };

  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(
      `📱 Instale o *Elo Nutri* no seu celular!\n\nAcompanhe sua saúde, alimentação e evolução.\n\n👉 ${installUrl}`
    );
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Instalar Elo Nutri",
          text: "Acompanhe sua saúde, alimentação e evolução corporal!",
          url: installUrl,
        });
      } catch {
        // user cancelled
      }
    }
  };

  if (isInstalled) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-primary/10 p-6">
        <Card className="max-w-md w-full text-center border-0 shadow-2xl">
          <CardContent className="pt-10 pb-10 space-y-5">
            <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto ring-4 ring-primary/20">
              <Check className="w-10 h-10 text-primary" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-foreground">App instalado!</h1>
              <p className="text-muted-foreground leading-relaxed">
                O Elo Nutri já está na sua tela inicial.<br />
                Abra pelo ícone do app para começar!
              </p>
            </div>
            <Button
              onClick={() => window.location.href = "/"}
              className="w-full gap-2"
              size="lg"
            >
              <ExternalLink className="w-5 h-5" />
              Abrir o app
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-primary/5 via-background to-primary/10 overflow-y-auto overscroll-y-contain" style={{ WebkitOverflowScrolling: 'touch' }}>
      <div className="max-w-md w-full space-y-4 mx-auto px-4 py-8 pb-16">
        {/* Main install card */}
        <Card className="border-0 shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-br from-primary to-primary/80 px-6 pt-8 pb-6 text-center">
            <div className="w-24 h-24 rounded-[1.5rem] overflow-hidden mx-auto shadow-xl ring-4 ring-white/20 mb-4">
              <img src="/pwa-icon-512.png" alt="Elo Nutri" className="w-full h-full object-cover" />
            </div>
            <h1 className="text-2xl font-bold text-primary-foreground">Elo Nutri</h1>
            <p className="text-primary-foreground/80 text-sm mt-1">
              Saúde & Bem-estar
            </p>
          </div>

          <CardContent className="pt-6 pb-6 space-y-5">
            <p className="text-center text-muted-foreground text-sm leading-relaxed">
              Instale o app no seu celular para acesso rápido, notificações e uso offline!
            </p>

            {/* Features */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { emoji: "⚡", label: "Rápido" },
                { emoji: "📴", label: "Offline" },
                { emoji: "🔔", label: "Avisos" },
              ].map((f) => (
                <div
                  key={f.label}
                  className="flex flex-col items-center gap-1 p-3 rounded-xl bg-secondary/50"
                >
                  <span className="text-xl">{f.emoji}</span>
                  <span className="text-xs font-medium text-muted-foreground">{f.label}</span>
                </div>
              ))}
            </div>

            {/* Install button or instructions */}
            {deferredPrompt ? (
              <Button onClick={handleInstall} className="w-full gap-2 h-12 text-base" size="lg">
                <Download className="w-5 h-5" />
                Instalar agora
              </Button>
            ) : isIOS ? (
              <div className="space-y-3">
                <p className="text-sm font-semibold text-foreground text-center">
                  📱 Para instalar no iPhone/iPad:
                </p>
                <div className="space-y-2">
                  {[
                    {
                      icon: Share,
                      step: "1",
                      text: (
                        <>Toque em <strong>Compartilhar</strong> <span className="text-muted-foreground">(ícone ↑)</span> no Safari</>
                      ),
                    },
                    {
                      icon: Plus,
                      step: "2",
                      text: (
                        <>Selecione <strong>"Adicionar à Tela de Início"</strong></>
                      ),
                    },
                    {
                      icon: ChevronRight,
                      step: "3",
                      text: (
                        <>Toque em <strong>"Adicionar"</strong> para confirmar</>
                      ),
                    },
                  ].map((item) => (
                    <div
                      key={item.step}
                      className="flex items-center gap-3 p-3 rounded-xl bg-secondary/50 transition-colors"
                    >
                      <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shrink-0 text-primary-foreground text-sm font-bold">
                        {item.step}
                      </div>
                      <span className="text-sm text-foreground">{item.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm font-semibold text-foreground text-center">
                  📱 Para instalar no Android:
                </p>
                <div className="space-y-2">
                  {[
                    {
                      icon: MoreVertical,
                      step: "1",
                      text: (
                        <>Toque no menu <strong>⋮</strong> do navegador</>
                      ),
                    },
                    {
                      icon: Download,
                      step: "2",
                      text: (
                        <>Selecione <strong>"Instalar app"</strong> ou <strong>"Adicionar à tela inicial"</strong></>
                      ),
                    },
                  ].map((item) => (
                    <div
                      key={item.step}
                      className="flex items-center gap-3 p-3 rounded-xl bg-secondary/50 transition-colors"
                    >
                      <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shrink-0 text-primary-foreground text-sm font-bold">
                        {item.step}
                      </div>
                      <span className="text-sm text-foreground">{item.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Share card */}
        <Card className="border-0 shadow-lg">
          <CardContent className="pt-5 pb-5 space-y-3">
            <p className="text-sm font-semibold text-foreground text-center">
              📤 Compartilhe com alguém
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1 gap-2 h-11"
                onClick={handleShareWhatsApp}
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </Button>
              <Button
                variant="outline"
                className="flex-1 gap-2 h-11"
                onClick={handleCopyLink}
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? "Copiado!" : "Copiar link"}
              </Button>
              {typeof navigator.share === "function" && (
                <Button
                  variant="outline"
                  size="icon"
                  className="h-11 w-11 shrink-0"
                  onClick={handleNativeShare}
                >
                  <Share className="w-4 h-4" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Elo Nutri © {new Date().getFullYear()} — Todos os direitos reservados
        </p>
      </div>
    </div>
  );
};

export default Install;
