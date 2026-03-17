import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, Clock, ChefHat } from "lucide-react";
import { Link } from "react-router-dom";

interface Recipe {
  id: string;
  title: string;
  image_url: string | null;
  prep_time_minutes: number;
  calories_per_serving: number | null;
  category: string;
  difficulty: string;
}

export function RecipeSuggestions() {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState<Recipe[]>([]);

  useEffect(() => {
    if (!user) return;

    const load = async () => {
      // Get user's liked recipes categories
      const { data: likes } = await supabase
        .from("recipe_likes")
        .select("recipe_id")
        .eq("user_id", user.id)
        .limit(20);

      let preferredCategories: string[] = [];

      if (likes && likes.length > 0) {
        const recipeIds = likes.map(l => l.recipe_id);
        const { data: likedRecipes } = await supabase
          .from("recipes")
          .select("category")
          .in("id", recipeIds);

        if (likedRecipes) {
          const catCounts = new Map<string, number>();
          likedRecipes.forEach(r => {
            catCounts.set(r.category, (catCounts.get(r.category) || 0) + 1);
          });
          preferredCategories = [...catCounts.entries()]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(([cat]) => cat);
        }
      }

      // Fetch suggested recipes
      let query = supabase
        .from("recipes")
        .select("id, title, image_url, prep_time_minutes, calories_per_serving, category, difficulty")
        .eq("published", true)
        .limit(4);

      if (preferredCategories.length > 0) {
        query = query.in("category", preferredCategories);
      }

      const { data } = await query.order("created_at", { ascending: false });
      
      if (data && data.length > 0) {
        setRecipes(data);
      } else {
        // Fallback: get any recent recipes
        const { data: fallback } = await supabase
          .from("recipes")
          .select("id, title, image_url, prep_time_minutes, calories_per_serving, category, difficulty")
          .eq("published", true)
          .order("created_at", { ascending: false })
          .limit(4);
        setRecipes(fallback || []);
      }
    };

    load();
  }, [user]);

  if (recipes.length === 0) return null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <ChefHat className="h-5 w-5 text-accent" /> Receitas para Você
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-2">
          {recipes.map(r => (
            <Link key={r.id} to={`/recipes/${r.id}`}>
              <div className="rounded-lg overflow-hidden border bg-card hover:shadow-md transition-shadow">
                {r.image_url ? (
                  <img src={r.image_url} alt={r.title} className="w-full h-20 object-cover" />
                ) : (
                  <div className="w-full h-20 bg-muted flex items-center justify-center text-2xl">🍽️</div>
                )}
                <div className="p-2">
                  <p className="text-xs font-medium line-clamp-2">{r.title}</p>
                  <div className="flex items-center gap-1 mt-1">
                    <Clock className="h-3 w-3 text-muted-foreground" />
                    <span className="text-[10px] text-muted-foreground">{r.prep_time_minutes}min</span>
                    {r.calories_per_serving && (
                      <>
                        <span className="text-[10px] text-muted-foreground">·</span>
                        <span className="text-[10px] text-muted-foreground">{r.calories_per_serving}kcal</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
