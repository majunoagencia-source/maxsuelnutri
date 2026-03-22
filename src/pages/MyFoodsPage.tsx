import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Package, ChefHat, Send, Trash2, Loader2 } from "lucide-react";
import { RecipeBuilder } from "@/components/RecipeBuilder";
import { RegisterFoodForm } from "@/components/RegisterFoodForm";

const statusLabels: Record<string, { label: string; class: string }> = {
  private: { label: "Privado", class: "bg-muted text-muted-foreground" },
  pending: { label: "Pendente", class: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300" },
  approved: { label: "Aprovado", class: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300" },
  rejected: { label: "Rejeitado", class: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300" },
  published: { label: "Publicado", class: "bg-primary/20 text-primary" },
};

export default function MyFoodsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [foods, setFoods] = useState<any[]>([]);
  const [recipes, setRecipes] = useState<any[]>([]);
  const [tab, setTab] = useState("foods");
  const [showRecipeBuilder, setShowRecipeBuilder] = useState(false);
  const [showFoodForm, setShowFoodForm] = useState(false);

  const loadData = async () => {
    if (!user) return;
    const [f, r] = await Promise.all([
      supabase.from("user_foods").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("user_recipes").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    ]);
    if (f.data) setFoods(f.data);
    if (r.data) setRecipes(r.data);
  };

  useEffect(() => { loadData(); }, [user]);

  const requestApproval = async (table: "user_foods" | "user_recipes", id: string) => {
    await supabase.from(table).update({ status: "pending" } as any).eq("id", id);
    toast({ title: "📩 Enviado para aprovação!" });
    loadData();
  };

  const deleteItem = async (table: "user_foods" | "user_recipes", id: string) => {
    await supabase.from(table).delete().eq("id", id);
    toast({ title: "Removido" });
    loadData();
  };

  const st = (status: string) => statusLabels[status] || statusLabels.private;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">🍽️ Meus Alimentos</h1>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" className="gap-1.5" onClick={() => setShowFoodForm(true)}>
          <Package className="h-4 w-4" /> Cadastrar Alimento
        </Button>
        <Button variant="outline" className="gap-1.5" onClick={() => setShowRecipeBuilder(true)}>
          <ChefHat className="h-4 w-4" /> Montar Receita
        </Button>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="w-full">
          <TabsTrigger value="foods" className="flex-1">Alimentos ({foods.length})</TabsTrigger>
          <TabsTrigger value="recipes" className="flex-1">Receitas ({recipes.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="foods" className="space-y-2 mt-3">
          {foods.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhum alimento cadastrado</p>}
          {foods.map(f => (
            <Card key={f.id}>
              <CardContent className="p-3 space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium">{f.name}</p>
                    <p className="text-xs text-muted-foreground">{f.calories_per_100g} kcal/100g • P: {f.protein_per_100g}g</p>
                  </div>
                  <Badge className={st(f.status).class}>{st(f.status).label}</Badge>
                </div>
                <div className="flex gap-1.5">
                  {f.status === "private" && (
                    <Button size="sm" variant="outline" className="gap-1 text-xs" onClick={() => requestApproval("user_foods", f.id)}>
                      <Send className="h-3 w-3" /> Enviar para aprovação
                    </Button>
                  )}
                  {f.status === "rejected" && f.admin_notes && (
                    <p className="text-[10px] text-destructive">Motivo: {f.admin_notes}</p>
                  )}
                  <Button size="sm" variant="ghost" className="ml-auto" onClick={() => deleteItem("user_foods", f.id)}>
                    <Trash2 className="h-3 w-3 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="recipes" className="space-y-2 mt-3">
          {recipes.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhuma receita criada</p>}
          {recipes.map(r => (
            <Card key={r.id}>
              <CardContent className="p-3 space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium">{r.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {r.calories_per_serving} kcal/porção • {r.servings} porções
                    </p>
                  </div>
                  <Badge className={st(r.status).class}>{st(r.status).label}</Badge>
                </div>
                <div className="flex gap-1.5">
                  {r.status === "private" && (
                    <Button size="sm" variant="outline" className="gap-1 text-xs" onClick={() => requestApproval("user_recipes", r.id)}>
                      <Send className="h-3 w-3" /> Enviar para aprovação
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" className="ml-auto" onClick={() => deleteItem("user_recipes", r.id)}>
                    <Trash2 className="h-3 w-3 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>

      {showRecipeBuilder && <RecipeBuilder onClose={() => setShowRecipeBuilder(false)} onSaved={loadData} />}
      {showFoodForm && <RegisterFoodForm onClose={() => setShowFoodForm(false)} onSaved={loadData} />}
    </div>
  );
}
