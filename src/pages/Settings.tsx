import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LogOut, Shield, Moon, Sun, Download, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";

export default function Settings() {
  const { user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate("/auth");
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
                // Clear all caches
                const names = await caches.keys();
                await Promise.all(names.map(n => caches.delete(n)));
                // Unregister and re-register service workers
                if ("serviceWorker" in navigator) {
                  const regs = await navigator.serviceWorker.getRegistrations();
                  for (const reg of regs) {
                    if (reg.waiting) reg.waiting.postMessage({ type: "SKIP_WAITING" });
                    await reg.update().catch(() => {});
                  }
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