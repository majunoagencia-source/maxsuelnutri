import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useUserPlan } from "@/hooks/useUserPlan";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Clock, Flame, Search, UtensilsCrossed, Lock, Crown } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { VipGateDialog } from "@/components/VipGateDialog";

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
  is_premium: boolean;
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
  const { isVip } = useUserPlan();
  const [vipDialogOpen, setVipDialogOpen] = useState(false);

  useEffect(() => {
    supabase
      .from("recipes")
      .select("id, title, description, image_url, servings, prep_time_minutes, calories_per_serving, protein_per_serving, category, is_premium")
      .eq("published", true)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (data) setRecipes(data);
      });
  }, []);

  const filtered = recipes.filter((r) => {
    const matchSearch = r.title.toLowerCase().includes(search.toLowerCase());
    const matchCat = category === "all" || r.category === category;
    return matchSearch && matchCat;
  });

  const handleRecipeClick = (recipe: Recipe, e: React.MouseEvent) => {
    if (recipe.is_premium && !isVip) {
      e.preventDefault();
      setVipDialogOpen(true);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">🍽️ Receitas Saudáveis</h1>
        <p className="text-muted-foreground">Descubra receitas deliciosas e nutritivas</p>
        {!isVip && (
          <Badge variant="outline" className="mt-2 text-accent border-accent">
            <Crown className="h-3 w-3 mr-1" />
            Receitas com 👑 são exclusivas para membros VIP
          </Badge>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar receita..."
            className="pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        {categories.map((cat) => (
          <Button
            key={cat.value}
            variant={category === cat.value ? "default" : "outline"}
            size="sm"
            onClick={() => setCategory(cat.value)}
          >
            {cat.label}
          </Button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {filtered.map((recipe) => {
          const locked = recipe.is_premium && !isVip;
          return (
            <Link
              key={recipe.id}
              to={locked ? "#" : `/recipes/${recipe.id}`}
              onClick={(e) => handleRecipeClick(recipe, e)}
              className="block"
            >
              <Card className={`overflow-hidden transition-shadow hover:shadow-md ${locked ? "opacity-70 grayscale-[20%]" : ""}`}>
                {recipe.image_url && (
                  <div className="relative">
                    <img
                      src={recipe.image_url}
                      alt={recipe.title}
                      className="h-40 w-full object-cover"
                      loading="lazy"
                    />
                    {locked && (
                      <div className="absolute inset-0 bg-background/50 backdrop-blur-[1px] flex items-center justify-center">
                        <div className="flex flex-col items-center gap-1">
                          <Lock className="h-6 w-6 text-accent" />
                          <span className="text-xs font-semibold text-accent">Conteúdo VIP</span>
                        </div>
                      </div>
                    )}
                    {recipe.is_premium && !locked && (
                      <Badge className="absolute top-2 right-2 bg-accent text-accent-foreground text-[10px]">
                        <Crown className="h-3 w-3 mr-1" /> Premium
                      </Badge>
                    )}
                  </div>
                )}
                <CardContent className="p-4">
                  <h3 className="font-semibold text-sm mb-1 flex items-center gap-1">
                    {recipe.title}
                    {locked && <Lock className="h-3 w-3 text-muted-foreground" />}
                  </h3>
                  {recipe.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{recipe.description}</p>
                  )}
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {recipe.prep_time_minutes} min
                    </span>
                    {recipe.calories_per_serving != null && (
                      <span className="flex items-center gap-1">
                        <Flame className="h-3 w-3" /> {recipe.calories_per_serving} kcal
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <UtensilsCrossed className="h-3 w-3" /> {recipe.servings} porção{recipe.servings > 1 ? "ões" : ""}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center space-y-2">
            <p className="text-lg font-semibold text-muted-foreground">⏳ Aguardando postagem...</p>
            <p className="text-sm text-muted-foreground">Novas receitas serão publicadas até as 18h. Fique de olho!</p>
          </CardContent>
        </Card>
      )}

      <VipGateDialog open={vipDialogOpen} onOpenChange={setVipDialogOpen} />
    </div>
  );
}
