import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { logAdminAction } from "@/lib/adminLogger";
import { Check, X, Clock, Search as SearchIcon, ChefHat, Package } from "lucide-react";

export default function AdminUserFoods() {
  const { toast } = useToast();
  const [tab, setTab] = useState("pending_foods");
  const [foods, setFoods] = useState<any[]>([]);
  const [recipes, setRecipes] = useState<any[]>([]);
  const [searchMisses, setSearchMisses] = useState<any[]>([]);

  const load = async () => {
    const [f, r, sm] = await Promise.all([
      supabase.from("user_foods").select("*").order("created_at", { ascending: false }),
      supabase.from("user_recipes").select("*").order("created_at", { ascending: false }),
      supabase.from("search_misses").select("*").eq("resolved", false).order("searched_at", { ascending: false }).limit(100),
    ]);
    if (f.data) setFoods(f.data);
    if (r.data) setRecipes(r.data);
    if (sm.data) setSearchMisses(sm.data);
  };

  useEffect(() => { load(); }, []);

  const pendingFoods = foods.filter(f => f.status === "pending");
  const pendingRecipes = recipes.filter(r => r.status === "pending");

  const approveFood = async (item: any) => {
    // Add to official foods table
    await supabase.from("foods").insert({
      name: item.name,
      calories_per_100g: item.calories_per_100g,
      protein_per_100g: item.protein_per_100g,
      carbs_per_100g: item.carbs_per_100g,
      fat_per_100g: item.fat_per_100g,
      fiber_per_100g: item.fiber_per_100g,
      food_type: item.food_type,
      confidence_score: 4,
      source: "user",
    });
    await supabase.from("user_foods").update({ status: "published" } as any).eq("id", item.id);
    await logAdminAction("approve_user_food", "user_food", item.id);
    toast({ title: "✅ Alimento aprovado e publicado!" });
    load();
  };

  const approveRecipe = async (item: any) => {
    await supabase.from("user_recipes").update({ status: "approved" } as any).eq("id", item.id);
    await logAdminAction("approve_user_recipe", "user_recipe", item.id);
    toast({ title: "✅ Receita aprovada!" });
    load();
  };

  const reject = async (table: string, id: string, notes: string) => {
    await supabase.from(table).update({ status: "rejected", admin_notes: notes || "Não aprovado" } as any).eq("id", id);
    await logAdminAction(`reject_${table}`, table, id);
    toast({ title: "Rejeitado" });
    load();
  };

  const resolveSearchMiss = async (id: string) => {
    await supabase.from("search_misses").update({ resolved: true } as any).eq("id", id);
    load();
  };

  // Aggregate search misses by term
  const missAgg = searchMisses.reduce<Record<string, { count: number; ids: string[] }>>((acc, m) => {
    const term = m.search_term.toLowerCase().trim();
    if (!acc[term]) acc[term] = { count: 0, ids: [] };
    acc[term].count++;
    acc[term].ids.push(m.id);
    return acc;
  }, {});
  const missEntries = Object.entries(missAgg).sort((a, b) => b[1].count - a[1].count);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">📋 Alimentos dos Usuários</h1>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="w-full flex-wrap h-auto gap-1 p-1">
          <TabsTrigger value="pending_foods" className="gap-1 text-xs">
            <Package className="h-3 w-3" /> Alimentos ({pendingFoods.length})
          </TabsTrigger>
          <TabsTrigger value="pending_recipes" className="gap-1 text-xs">
            <ChefHat className="h-3 w-3" /> Receitas ({pendingRecipes.length})
          </TabsTrigger>
          <TabsTrigger value="search_misses" className="gap-1 text-xs">
            <SearchIcon className="h-3 w-3" /> Buscas ({missEntries.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending_foods" className="space-y-3 mt-3">
          {pendingFoods.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhum alimento pendente</p>}
          {pendingFoods.map(f => (
            <Card key={f.id}>
              <CardContent className="p-4 space-y-3">
                <div>
                  <p className="font-semibold">{f.name}</p>
                  <p className="text-xs text-muted-foreground">Tipo: {f.food_type} • Fonte: {f.source}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="secondary">{f.calories_per_100g} kcal</Badge>
                  <Badge variant="secondary">P: {f.protein_per_100g}g</Badge>
                  <Badge variant="secondary">C: {f.carbs_per_100g}g</Badge>
                  <Badge variant="secondary">G: {f.fat_per_100g}g</Badge>
                </div>
                {f.label_photo_url && (
                  <img src={f.label_photo_url} alt="Rótulo" className="rounded-lg max-h-32 object-contain" />
                )}
                <div className="flex gap-2">
                  <Button size="sm" className="gap-1" onClick={() => approveFood(f)}>
                    <Check className="h-3.5 w-3.5" /> Aprovar
                  </Button>
                  <Button size="sm" variant="destructive" className="gap-1" onClick={() => reject("user_foods", f.id, "")}>
                    <X className="h-3.5 w-3.5" /> Rejeitar
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="pending_recipes" className="space-y-3 mt-3">
          {pendingRecipes.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhuma receita pendente</p>}
          {pendingRecipes.map(r => (
            <Card key={r.id}>
              <CardContent className="p-4 space-y-3">
                <div>
                  <p className="font-semibold">{r.name}</p>
                  <p className="text-xs text-muted-foreground">{r.servings} porções • {r.calories_per_serving} kcal/porção</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="secondary">P: {r.protein_per_serving}g</Badge>
                  <Badge variant="secondary">C: {r.carbs_per_serving}g</Badge>
                  <Badge variant="secondary">G: {r.fat_per_serving}g</Badge>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" className="gap-1" onClick={() => approveRecipe(r)}>
                    <Check className="h-3.5 w-3.5" /> Aprovar
                  </Button>
                  <Button size="sm" variant="destructive" className="gap-1" onClick={() => reject("user_recipes", r.id, "")}>
                    <X className="h-3.5 w-3.5" /> Rejeitar
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="search_misses" className="space-y-3 mt-3">
          <p className="text-sm text-muted-foreground">Termos buscados sem resultado — use para identificar alimentos que faltam na base.</p>
          {missEntries.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhuma busca sem resultado</p>}
          {missEntries.map(([term, data]) => (
            <Card key={term}>
              <CardContent className="p-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">"{term}"</p>
                  <p className="text-xs text-muted-foreground">{data.count}x buscado</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => data.ids.forEach(id => resolveSearchMiss(id))}>
                  Resolvido
                </Button>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
