import { useEffect, useState } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useUserPlan } from "@/hooks/useUserPlan";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ArrowLeft, Clock, Flame, Minus, Plus, UtensilsCrossed, Play, Heart, Bookmark, MessageCircle, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { VipGateDialog } from "@/components/VipGateDialog";

interface Recipe {
  id: string; title: string; description: string | null; image_url: string | null;
  video_url: string | null; servings: number; prep_time_minutes: number;
  calories_per_serving: number | null; protein_per_serving: number | null;
  carbs_per_serving: number | null; fat_per_serving: number | null;
}
interface Ingredient { id: string; name: string; quantity: number; unit: string; position: number }
interface Step { id: string; step_number: number; instruction: string }
interface Comment { id: string; user_id: string; content: string; created_at: string; profile?: { name: string; avatar_url: string | null } }

export default function RecipeDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { isVip } = useUserPlan();
  const [recipe, setRecipe] = useState<(Recipe & { is_premium?: boolean }) | null>(null);
  const [showVipGate, setShowVipGate] = useState(false);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [steps, setSteps] = useState<Step[]>([]);
  const [portions, setPortions] = useState(1);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [saved, setSaved] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [showComments, setShowComments] = useState(false);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      supabase.from("recipes").select("*").eq("id", id).single(),
      supabase.from("recipe_ingredients").select("*").eq("recipe_id", id).order("position"),
      supabase.from("recipe_steps").select("*").eq("recipe_id", id).order("step_number"),
      supabase.from("recipe_likes").select("id, user_id").eq("recipe_id", id),
      supabase.from("recipe_comments").select("*").eq("recipe_id", id).order("created_at", { ascending: false }),
    ]).then(([rRes, iRes, sRes, likesRes, commentsRes]) => {
      if (rRes.data) { setRecipe(rRes.data as Recipe); setPortions(rRes.data.servings); }
      if (iRes.data) setIngredients(iRes.data as Ingredient[]);
      if (sRes.data) setSteps(sRes.data as Step[]);
      if (likesRes.data) {
        setLikeCount(likesRes.data.length);
        setLiked(!!likesRes.data.find((l: any) => l.user_id === user?.id));
      }
      if (commentsRes.data) setComments(commentsRes.data as Comment[]);
    });

    // Check if saved
    if (user) {
      supabase.from("recipe_saves").select("id").eq("recipe_id", id).eq("user_id", user.id).maybeSingle()
        .then(({ data }) => setSaved(!!data));
    }
  }, [id, user]);

  // Load comment profiles
  useEffect(() => {
    if (comments.length === 0) return;
    const userIds = [...new Set(comments.map(c => c.user_id))];
    supabase.from("profiles").select("id, name, avatar_url").in("id", userIds)
      .then(({ data }) => {
        if (!data) return;
        const profileMap = Object.fromEntries(data.map(p => [p.id, p]));
        setComments(prev => prev.map(c => ({ ...c, profile: profileMap[c.user_id] || { name: "Usuário", avatar_url: null } })));
      });
  }, [comments.length]);

  const toggleLike = async () => {
    if (!user || !id) return;
    if (liked) {
      await supabase.from("recipe_likes").delete().eq("recipe_id", id).eq("user_id", user.id);
      setLiked(false);
      setLikeCount(c => c - 1);
    } else {
      await supabase.from("recipe_likes").insert({ recipe_id: id, user_id: user.id });
      setLiked(true);
      setLikeCount(c => c + 1);
    }
  };

  const toggleSave = async () => {
    if (!user || !id) return;
    if (saved) {
      await supabase.from("recipe_saves").delete().eq("recipe_id", id).eq("user_id", user.id);
      setSaved(false);
      toast.success("Receita removida dos salvos");
    } else {
      await supabase.from("recipe_saves").insert({ recipe_id: id, user_id: user.id });
      setSaved(true);
      toast.success("Receita salva!");
    }
  };

  const submitComment = async () => {
    if (!user || !id || !newComment.trim()) return;
    const { data, error } = await supabase.from("recipe_comments").insert({
      recipe_id: id, user_id: user.id, content: newComment.trim(),
    }).select().single();
    if (error) { toast.error("Erro ao comentar"); return; }
    setComments(prev => [{ ...data, profile: undefined } as Comment, ...prev]);
    setNewComment("");
  };

  const deleteComment = async (commentId: string) => {
    await supabase.from("recipe_comments").delete().eq("id", commentId);
    setComments(prev => prev.filter(c => c.id !== commentId));
  };

  if (!recipe) return <div className="p-8 text-center text-muted-foreground">Carregando...</div>;

  // Block premium recipes for visitors
  if (recipe.is_premium && !isVip) {
    return (
      <div className="space-y-6">
        <Link to="/recipes" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
          <ArrowLeft className="h-4 w-4" /> Voltar
        </Link>
        <Card className="py-12 text-center">
          <CardContent className="space-y-4">
            <p className="text-lg font-semibold">Esta receita é exclusiva para membros VIP</p>
            <Button onClick={() => setShowVipGate(true)}>Quero acesso VIP</Button>
          </CardContent>
        </Card>
        <VipGateDialog open={showVipGate} onOpenChange={setShowVipGate} />
      </div>
    );
  }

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

      {/* Like, Save, Comment actions */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" className="gap-1.5" onClick={toggleLike}>
          <Heart className={`h-5 w-5 ${liked ? "fill-red-500 text-red-500" : ""}`} />
          <span className="text-sm">{likeCount}</span>
        </Button>
        <Button variant="ghost" size="sm" className="gap-1.5" onClick={toggleSave}>
          <Bookmark className={`h-5 w-5 ${saved ? "fill-primary text-primary" : ""}`} />
          <span className="text-sm">{saved ? "Salvo" : "Salvar"}</span>
        </Button>
        <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setShowComments(!showComments)}>
          <MessageCircle className="h-5 w-5" />
          <span className="text-sm">{comments.length}</span>
        </Button>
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
              <span className="text-lg font-bold">{Math.round((recipe.calories_per_serving || 0))}</span>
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

      {/* Comments section */}
      {showComments && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <MessageCircle className="h-4 w-4" /> Comentários ({comments.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {user && (
              <div className="flex gap-2">
                <Textarea
                  placeholder="Escreva um comentário..."
                  value={newComment}
                  onChange={e => setNewComment(e.target.value)}
                  rows={2}
                  className="flex-1"
                />
                <Button size="icon" className="h-auto" onClick={submitComment} disabled={!newComment.trim()}>
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            )}

            {comments.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">Nenhum comentário ainda. Seja o primeiro!</p>
            ) : (
              <div className="space-y-3">
                {comments.map(c => (
                  <div key={c.id} className="flex gap-3">
                    <Avatar className="h-8 w-8 flex-shrink-0">
                      <AvatarFallback className="text-xs">{(c.profile?.name || "U")[0]}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{c.profile?.name || "Usuário"}</span>
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(c.created_at), { addSuffix: true, locale: ptBR })}
                        </span>
                        {c.user_id === user?.id && (
                          <Button size="icon" variant="ghost" className="h-6 w-6 ml-auto" onClick={() => deleteComment(c.id)}>
                            <Trash2 className="h-3 w-3 text-destructive" />
                          </Button>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">{c.content}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
