import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, Check, X } from "lucide-react";

interface FoodRequest {
  id: string;
  food_name: string;
  status: string;
  ai_calories_per_100g: number;
  ai_protein_per_100g: number;
  created_at: string;
  admin_notes: string;
}

const statusConfig: Record<string, { label: string; icon: any; color: string }> = {
  pending: { label: "Pendente", icon: Clock, color: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300" },
  approved: { label: "Aprovado", icon: Check, color: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300" },
  rejected: { label: "Rejeitado", icon: X, color: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300" },
};

export function MyFoodRequests({ refreshKey }: { refreshKey?: number }) {
  const { user } = useAuth();
  const [requests, setRequests] = useState<FoodRequest[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("food_requests")
      .select("id, food_name, status, ai_calories_per_100g, ai_protein_per_100g, created_at, admin_notes")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10)
      .then(({ data }) => { if (data) setRequests(data as FoodRequest[]); });
  }, [user, refreshKey]);

  if (requests.length === 0) return null;

  return (
    <Card>
      <CardContent className="p-4 space-y-2">
        <p className="text-xs font-semibold text-muted-foreground mb-2">📋 Minhas solicitações</p>
        {requests.map((r) => {
          const cfg = statusConfig[r.status] || statusConfig.pending;
          const Icon = cfg.icon;
          return (
            <div key={r.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{r.food_name}</p>
                <p className="text-[10px] text-muted-foreground">
                  {r.ai_calories_per_100g} kcal · P{r.ai_protein_per_100g}g /100g
                </p>
                {r.admin_notes && <p className="text-[10px] text-muted-foreground italic mt-0.5">"{r.admin_notes}"</p>}
              </div>
              <Badge className={`${cfg.color} gap-1 text-[10px]`}>
                <Icon className="h-3 w-3" /> {cfg.label}
              </Badge>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
