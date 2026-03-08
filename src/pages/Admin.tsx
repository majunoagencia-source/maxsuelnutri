import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Users, Activity, UtensilsCrossed } from "lucide-react";
import { Link } from "react-router-dom";

interface UserProfile {
  id: string;
  name: string;
  active: boolean;
  created_at: string;
  current_weight: number | null;
  main_goal: string | null;
}

export default function Admin() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [stats, setStats] = useState({ totalUsers: 0, activeToday: 0 });
  const { toast } = useToast();

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, name, active, created_at, current_weight, main_goal")
      .order("created_at", { ascending: false });

    if (data) {
      setUsers(data as UserProfile[]);
      const today = new Date().toISOString().split("T")[0];
      // Count active today via daily_logs
      const { count } = await supabase
        .from("daily_logs")
        .select("user_id", { count: "exact", head: true })
        .eq("log_date", today);
      setStats({ totalUsers: data.length, activeToday: count || 0 });
    }
    if (error) toast({ title: "Erro", description: error.message, variant: "destructive" });
  };

  const toggleActive = async (userId: string, currentActive: boolean) => {
    const { error } = await supabase
      .from("profiles")
      .update({ active: !currentActive })
      .eq("id", userId);

    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      loadUsers();
    }
  };

  const goalLabels: Record<string, string> = {
    lose_weight: "Emagrecer",
    maintain: "Manter",
    gain_muscle: "Ganhar massa",
    improve_habits: "Hábitos",
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">🛡️ Painel Admin</h1>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardContent className="flex flex-col items-center p-6">
            <Users className="h-8 w-8 text-primary mb-2" />
            <span className="text-3xl font-bold">{stats.totalUsers}</span>
            <span className="text-xs text-muted-foreground">Usuários cadastrados</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center p-6">
            <Activity className="h-8 w-8 text-wellness-green mb-2" />
            <span className="text-3xl font-bold">{stats.activeToday}</span>
            <span className="text-xs text-muted-foreground">Ativos hoje</span>
          </CardContent>
        </Card>
      </div>

      {/* Quick admin links */}
      <Card>
        <CardContent className="p-4">
          <Button asChild variant="outline" className="w-full">
            <Link to="/admin/recipes" className="flex items-center gap-2">
              <UtensilsCrossed className="h-4 w-4" /> Gerenciar Receitas
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* Users list */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Usuários</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {users.map((u) => (
              <div key={u.id} className="flex items-center justify-between rounded-lg bg-secondary p-4">
                <div>
                  <p className="font-medium">{u.name || "Sem nome"}</p>
                  <p className="text-xs text-muted-foreground">
                    {u.current_weight ? `${u.current_weight}kg` : "—"}{" "}
                    · {goalLabels[u.main_goal || ""] || "—"}{" "}
                    · {new Date(u.created_at).toLocaleDateString("pt-BR")}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant={u.active ? "outline" : "destructive"}
                  onClick={() => toggleActive(u.id, u.active)}
                >
                  {u.active ? "Desativar" : "Ativar"}
                </Button>
              </div>
            ))}
            {users.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">Nenhum usuário encontrado.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
