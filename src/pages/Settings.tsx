import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { LogOut, Shield, Moon, Sun, Download, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { toggleDarkMode, setAutoDarkMode } from "@/components/AutoDarkMode";

export default function Settings() {
  const { user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const [isDark, setIsDark] = useState(document.documentElement.classList.contains("dark"));
  const [autoDark, setAutoDark] = useState(localStorage.getItem("auto-dark-mode") === "true");

  const handleLogout = async () => {
    await signOut();
    navigate("/auth");
  };

  const handleToggleDark = () => {
    toggleDarkMode();
    setIsDark(document.documentElement.classList.contains("dark"));
  };

  const handleAutoDark = (enabled: boolean) => {
    setAutoDark(enabled);
    setAutoDarkMode(enabled);
    setIsDark(document.documentElement.classList.contains("dark"));
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">⚙️ Configurações</h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Conta</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-sm text-muted-foreground">E-mail</p>
            <p className="font-medium">{user?.email}</p>
          </div>
          <Button variant="destructive" onClick={handleLogout} className="w-full">
            <LogOut className="mr-2 h-4 w-4" />
            Sair da conta
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Aparência</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {isDark ? <Moon className="h-4 w-4 text-primary" /> : <Sun className="h-4 w-4 text-accent" />}
              <div>
                <p className="text-sm font-medium">Modo escuro</p>
                <p className="text-[10px] text-muted-foreground">Ativar/desativar tema escuro</p>
              </div>
            </div>
            <Switch checked={isDark} onCheckedChange={handleToggleDark} />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Moon className="h-4 w-4 text-wellness-purple" />
              <div>
                <p className="text-sm font-medium">Modo escuro automático</p>
                <p className="text-[10px] text-muted-foreground">Ativa escuro das 20h às 6h</p>
              </div>
            </div>
            <Switch checked={autoDark} onCheckedChange={handleAutoDark} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">App</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button asChild variant="outline" className="w-full justify-start gap-2">
            <Link to="/install">
              <Download className="h-4 w-4" />
              Instalar aplicativo
            </Link>
          </Button>
          <Button
            variant="outline"
            className="w-full justify-start gap-2"
            onClick={async () => {
              try {
                if ("caches" in window) {
                  const names = await caches.keys();
                  await Promise.all(names.map(n => caches.delete(n)));
                }
                if ("serviceWorker" in navigator) {
                  const regs = await navigator.serviceWorker.getRegistrations();
                  await Promise.all(regs.map(r => r.unregister()));
                }
                window.location.reload();
              } catch {
                window.location.reload();
              }
            }}
          >
            <RefreshCw className="h-4 w-4" />
            Atualizar app
          </Button>
        </CardContent>
      </Card>

      {isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Administração</CardTitle>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full justify-start gap-2">
              <Link to="/admin">
                <Shield className="h-4 w-4" />
                Painel Administrativo
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="text-center text-xs text-muted-foreground pt-4">
        <p>Elo Nutri v1.0</p>
        <p className="mt-1">Acompanhe sua saúde, hábitos e evolução.</p>
      </div>
    </div>
  );
}
