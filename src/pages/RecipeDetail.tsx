import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Clock, Flame, Minus, Plus, UtensilsCrossed, Play } from "lucide-react";

interface Recipe {
  id: string; title: string; description: string | null; image_url: string | null;
  video_url: string | null; servings: number; prep_time_minutes: number;
  calories_per_serving: number | null; protein_per_serving: number | null;
  carbs_per_serving: number | null; fat_per_serving: number | null;
}
interface Ingredient { id: string; name: string; quantity: number; unit: string; position: number }
interface Step { id: string; step_number: number; instruction: string }

export default function RecipeDetail() {
  const { id } = useParams<{ id: string }>();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [steps, setSteps] = useState<Step[]>([]);
  const [portions, setPortions] = useState(1);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      supabase.from("recipes").select("*").eq("id", id).single(),
      supabase.from("recipe_ingredients").select("*").eq("recipe_id", id).order("position"),
      supabase.from("recipe_steps").select("*").eq("recipe_id", id).order("step_number"),
    ]).then(([rRes, iRes, sRes]) => {
      if (rRes.data) { setRecipe(rRes.data as Recipe); setPortions(rRes.data.servings); }
      if (iRes.data) setIngredients(iRes.data as Ingredient[]);
      if (sRes.data) setSteps(sRes.data as Step[]);
    });
  }, [id]);

  if (!recipe) return <div className="p-8 text-center text-muted-foreground">Carregando...</div>;

  const ratio = portions / recipe.servings;

  const getVideoEmbed = (url: string) => {
    const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&]+)/);
    if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`;
    return url;
  };

  return (
    <div className="space-y-6">
      <Link to="/recipes" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
        <ArrowLeft className="h-4 w-4" /> Voltar
      </Link>

      {recipe.image_url && (
        <img src={recipe.image_url} alt={recipe.title} className="w-full h-48 sm:h-64 object-cover rounded-xl" />
      )}

      <div>
        <h1 className="text-2xl font-bold">{recipe.title}</h1>
        {recipe.description && <p className="text-sm text-muted-foreground mt-1">{recipe.description}</p>}
      </div>

      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-1"><Clock className="h-4 w-4" /> {recipe.prep_time_minutes}min</span>
        <span className="flex items-center gap-1"><UtensilsCrossed className="h-4 w-4" /> {recipe.servings} porções</span>
      </div>

      {/* Nutritional info per serving */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Valores Nutricionais (por porção)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-4 gap-3 text-center">
            <div>
              <Flame className="h-5 w-5 text-wellness-orange mx-auto mb-1" />
              <span className="text-lg font-bold">{Math.round((recipe.calories_per_serving || 0) * ratio / portions * portions)}</span>
              <p className="text-[10px] text-muted-foreground">kcal</p>
            </div>
            <div>
              <span className="text-lg font-bold">{((recipe.protein_per_serving || 0)).toFixed(1)}</span>
              <p className="text-[10px] text-muted-foreground">Proteína (g)</p>
            </div>
            <div>
              <span className="text-lg font-bold">{((recipe.carbs_per_serving || 0)).toFixed(1)}</span>
              <p className="text-[10px] text-muted-foreground">Carbos (g)</p>
            </div>
            <div>
              <span className="text-lg font-bold">{((recipe.fat_per_serving || 0)).toFixed(1)}</span>
              <p className="text-[10px] text-muted-foreground">Gordura (g)</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Portion adjuster */}
      <Card>
        <CardContent className="flex items-center justify-between p-4">
          <span className="text-sm font-medium">Porções</span>
          <div className="flex items-center gap-3">
            <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => setPortions(p => Math.max(1, p - 1))}>
              <Minus className="h-4 w-4" />
            </Button>
            <span className="text-lg font-bold w-8 text-center">{portions}</span>
            <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => setPortions(p => p + 1)}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Ingredients */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Ingredientes</CardTitle>
        </CardHeader>
        <CardContent>
          {ingredients.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum ingrediente cadastrado.</p>
          ) : (
            <ul className="space-y-2">
              {ingredients.map(ing => (
                <li key={ing.id} className="flex items-center gap-2 text-sm">
                  <span className="h-2 w-2 rounded-full bg-primary flex-shrink-0" />
                  <span className="font-medium">{(ing.quantity * ratio).toFixed(ing.quantity * ratio >= 10 ? 0 : 1)} {ing.unit}</span>
                  <span className="text-muted-foreground">{ing.name}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Steps */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Modo de Preparo</CardTitle>
        </CardHeader>
        <CardContent>
          {steps.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum passo cadastrado.</p>
          ) : (
            <ol className="space-y-4">
              {steps.map(s => (
                <li key={s.id} className="flex gap-3">
                  <span className="flex-shrink-0 w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">
                    {s.step_number}
                  </span>
                  <p className="text-sm pt-1">{s.instruction}</p>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>

      {/* Video */}
      {recipe.video_url && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2"><Play className="h-4 w-4" /> Vídeo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="aspect-video rounded-lg overflow-hidden">
              <iframe src={getVideoEmbed(recipe.video_url)} className="w-full h-full" allowFullScreen allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Adjusted nutritional totals */}
      {portions !== recipe.servings && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-4">
            <p className="text-sm font-medium mb-2">Total para {portions} porções:</p>
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              <div><span className="font-bold">{Math.round((recipe.calories_per_serving || 0) * ratio)}</span><br />kcal</div>
              <div><span className="font-bold">{((recipe.protein_per_serving || 0) * ratio).toFixed(1)}</span><br />Prot (g)</div>
              <div><span className="font-bold">{((recipe.carbs_per_serving || 0) * ratio).toFixed(1)}</span><br />Carb (g)</div>
              <div><span className="font-bold">{((recipe.fat_per_serving || 0) * ratio).toFixed(1)}</span><br />Gord (g)</div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
