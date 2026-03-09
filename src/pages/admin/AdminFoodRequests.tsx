import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { logAdminAction } from "@/lib/adminLogger";
import { Check, X, Clock, User } from "lucide-react";

interface FoodRequest {
  id: string;
  user_id: string;
  food_name: string;
  preparation: string;
  ai_calories_per_100g: number;
  ai_protein_per_100g: number;
  ai_carbs_per_100g: number;
  ai_fat_per_100g: number;
  ai_fiber_per_100g: number;
  ai_category: string;
  ai_processing_level: string;
  ai_glycemic_impact: string;
  status: string;
  admin_notes: string;
  created_at: string;
}

interface AutoApproveUser {
  id: string;
  name: string;
  can_add_foods: boolean;
}

export default function AdminFoodRequests() {
  const [requests, setRequests] = useState<FoodRequest[]>([]);
  const [tab, setTab] = useState("pending");
  const [users, setUsers] = useState<AutoApproveUser[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const { toast } = useToast();

  useEffect(() => { loadRequests(); loadUsers(); }, []);

  const loadRequests = async () => {
    const { data } = await supabase
      .from("food_requests")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setRequests(data as FoodRequest[]);
  };

  const loadUsers = async () => {
    const { data } = await supabase
      .from("profiles")
      .select("id, name, can_add_foods")
      .order("name");
    if (data) setUsers(data as AutoApproveUser[]);
  };

  const approve = async (req: FoodRequest) => {
    // Add to foods table
    const { error: foodError } = await supabase.from("foods").insert({
      name: req.food_name,
      calories_per_100g: req.ai_calories_per_100g,
      protein_per_100g: req.ai_protein_per_100g,
      carbs_per_100g: req.ai_carbs_per_100g,
      fat_per_100g: req.ai_fat_per_100g,
      fiber_per_100g: req.ai_fiber_per_100g,
      category: req.ai_category,
      processing_level: req.ai_processing_level,
      glycemic_impact: req.ai_glycemic_impact,
    });

    if (foodError) {
      toast({ title: "Erro ao cadastrar alimento", description: foodError.message, variant: "destructive" });
      return;
    }

    await supabase
      .from("food_requests")
      .update({ status: "approved", reviewed_at: new Date().toISOString() })
      .eq("id", req.id);

    await logAdminAction("approve_food_request", "food_request", req.id);
    toast({ title: "✅ Alimento aprovado e cadastrado!" });
    loadRequests();
  };

  const reject = async (id: string) => {
    await supabase
      .from("food_requests")
      .update({ status: "rejected", reviewed_at: new Date().toISOString() })
      .eq("id", id);
    await logAdminAction("reject_food_request", "food_request", id);
    toast({ title: "Solicitação rejeitada" });
    loadRequests();
  };

  const toggleAutoApprove = async (userId: string, current: boolean) => {
    await supabase.from("profiles").update({ can_add_foods: !current }).eq("id", userId);
    await logAdminAction(current ? "revoke_food_auto_approve" : "grant_food_auto_approve", "profile", userId);
    toast({ title: current ? "Permissão revogada" : "Permissão concedida" });
    loadUsers();
  };

  const filtered = requests.filter((r) => r.status === tab);
  const filteredUsers = userSearch
    ? users.filter((u) => u.name.toLowerCase().includes(userSearch.toLowerCase()))
    : users;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">📋 Solicitações de Alimentos</h1>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="pending" className="gap-1">
            <Clock className="h-3.5 w-3.5" /> Pendentes ({requests.filter(r => r.status === "pending").length})
          </TabsTrigger>
          <TabsTrigger value="approved">✅ Aprovados</TabsTrigger>
          <TabsTrigger value="rejected">❌ Rejeitados</TabsTrigger>
          <TabsTrigger value="auto-approve" className="gap-1">
            <User className="h-3.5 w-3.5" /> Auto-aprovação
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-3">
          {filtered.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhuma solicitação pendente</p>}
          {filtered.map((req) => (
            <Card key={req.id}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold">{req.food_name}</p>
                    {req.preparation && <p className="text-xs text-muted-foreground">Preparo: {req.preparation}</p>}
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(req.created_at).toLocaleDateString("pt-BR")}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="secondary">{req.ai_calories_per_100g} kcal</Badge>
                  <Badge variant="secondary">P: {req.ai_protein_per_100g}g</Badge>
                  <Badge variant="secondary">C: {req.ai_carbs_per_100g}g</Badge>
                  <Badge variant="secondary">G: {req.ai_fat_per_100g}g</Badge>
                  <Badge variant="secondary">F: {req.ai_fiber_per_100g}g</Badge>
                  <Badge variant="outline">{req.ai_category}</Badge>
                  <Badge variant="outline">{req.ai_processing_level}</Badge>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" className="gap-1" onClick={() => approve(req)}>
                    <Check className="h-3.5 w-3.5" /> Aprovar
                  </Button>
                  <Button size="sm" variant="destructive" className="gap-1" onClick={() => reject(req.id)}>
                    <X className="h-3.5 w-3.5" /> Rejeitar
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="approved" className="space-y-2">
          {filtered.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhum aprovado ainda</p>}
          {filtered.map((req) => (
            <Card key={req.id}>
              <CardContent className="p-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">{req.food_name}</p>
                  <p className="text-xs text-muted-foreground">{req.ai_calories_per_100g} kcal/100g</p>
                </div>
                <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">Aprovado</Badge>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="rejected" className="space-y-2">
          {filtered.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhum rejeitado</p>}
          {filtered.map((req) => (
            <Card key={req.id}>
              <CardContent className="p-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">{req.food_name}</p>
                  <p className="text-xs text-muted-foreground">{req.ai_calories_per_100g} kcal/100g</p>
                </div>
                <Badge className="bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300">Rejeitado</Badge>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="auto-approve" className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Usuários com permissão podem cadastrar alimentos diretamente sem aprovação.
          </p>
          <Input
            placeholder="Buscar usuário..."
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
          />
          <div className="space-y-2">
            {filteredUsers.map((u) => (
              <Card key={u.id}>
                <CardContent className="p-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{u.name}</p>
                    <p className="text-[10px] text-muted-foreground">{u.id}</p>
                  </div>
                  <Button
                    size="sm"
                    variant={u.can_add_foods ? "destructive" : "default"}
                    onClick={() => toggleAutoApprove(u.id, u.can_add_foods)}
                  >
                    {u.can_add_foods ? "Revogar" : "Permitir"}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
