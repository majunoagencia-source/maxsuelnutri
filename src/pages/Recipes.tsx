import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Clock, Flame, Search, UtensilsCrossed } from "lucide-react";
import { Link } from "react-router-dom";

interface Recipe {
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  servings: number;
  prep_time_minutes: number;
  calories_per_serving: number | null;
  protein_per_serving: number | null;
  category: string;
}

const categories = [
  { value: "all", label: "Todas" },
  { value: "cafe", label: "☕ Café da Manhã" },
  { value: "almoco", label: "🍛 Almoço" },
  { value: "jantar", label: "🌙 Jantar" },
  { value: "lanche", label: "🥪 Lanche" },
  { value: "sobremesa", label: "🍰 Sobremesa" },
  { value: "geral", label: "🍽️ Geral" },
];

export default function Recipes() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");

  useEffect(() => {
    supabase
      .from("recipes")
      .select("id, title, description, image_url, servings, prep_time_minutes, calories_per_serving, protein_per_serving, category")
      .eq("published", true)
      .order("created_at", { ascending: false })
      .then(({ data }) => { if (data) setRecipes(data as Recipe[]); });
  }, []);

  const filtered = recipes.filter(r => {
    const matchSearch = r.title.toLowerCase().includes(search.toLowerCase()) ||
      r.description?.toLowerCase().includes(search.toLowerCase());
    const matchCategory = category === "all" || r.category === category;
    return matchSearch && matchCategory;
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">🍽️ Receitas Saudáveis</h1>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Buscar receita..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
      </div>

      {/* Category filter */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {categories.map(c => (
          <Button
            key={c.value}
            size="sm"
            variant={category === c.value ? "default" : "outline"}
            className="flex-shrink-0 text-xs"
            onClick={() => setCategory(c.value)}
          >
            {c.label}
          </Button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center p-8">
            <UtensilsCrossed className="h-12 w-12 text-muted-foreground mb-3" />
            <p className="text-muted-foreground text-sm">
              {recipes.length === 0 ? "Nenhuma receita disponível ainda." : "Nenhuma receita encontrada."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map(r => (
            <Link key={r.id} to={`/recipes/${r.id}`}>
              <Card className="overflow-hidden hover:shadow-md transition-shadow h-full">
                {r.image_url && (
                  <img src={r.image_url} alt={r.title} className="w-full h-40 object-cover" />
                )}
                <CardContent className="p-4 space-y-2">
                  <h3 className="font-semibold text-base line-clamp-1">{r.title}</h3>
                  {r.description && <p className="text-xs text-muted-foreground line-clamp-2">{r.description}</p>}
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {r.prep_time_minutes}min</span>
                    <span className="flex items-center gap-1"><UtensilsCrossed className="h-3 w-3" /> {r.servings} porções</span>
                    {r.calories_per_serving != null && (
                      <span className="flex items-center gap-1"><Flame className="h-3 w-3" /> {r.calories_per_serving}kcal</span>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
