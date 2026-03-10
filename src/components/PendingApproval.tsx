import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import logoEloNutri from "@/assets/logo-elo-nutri.png";
import { Clock } from "lucide-react";

export function PendingApproval() {
  const { signOut } = useAuth();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <img src={logoEloNutri} alt="Elo Nutri" className="mx-auto h-24 w-24 mb-4" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex justify-center">
            <Clock className="h-12 w-12 text-primary animate-pulse" />
          </div>
          <h2 className="text-xl font-bold">Aguardando aprovação</h2>
          <p className="text-muted-foreground text-sm">
            Sua conta foi criada com sucesso! O administrador precisa aprovar seu acesso antes que você possa usar o aplicativo. Você será notificado assim que for aprovado.
          </p>
          <Button variant="outline" onClick={signOut} className="w-full">
            Sair
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
