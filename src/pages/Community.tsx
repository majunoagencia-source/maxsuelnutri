import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { compressImage } from "@/lib/imageCompression";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Heart, MessageCircle, Trophy, Users, Send, UserPlus, UserCheck, ImagePlus, X, Bookmark, BookmarkCheck } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Post {
  id: string; user_id: string; activity_type: string; content: string;
  created_at: string; likes_count: number; comments_count: number;
  user_liked: boolean; user_saved: boolean; user_name: string; user_avatar: string | null;
  image_url: string | null; metadata: any;
}

interface Challenge {
  id: string; title: string; description: string | null; challenge_type: string;
  duration_days: number; goal_value: number; icon: string;
  participant_count: number; joined: boolean; progress: number; completed: boolean;
}

interface UserBadge {
  id: string; badge_name: string; badge_icon: string; badge_description: string | null; earned_at: string;
}

interface Comment {
  id: string; user_id: string; content: string; created_at: string;
  user_name: string; user_avatar: string | null;
}

const activityIcons: Record<string, string> = {
  walk_start: "🚶", walk_end: "🚶‍♂️", workout_start: "💪", workout_end: "🏋️",
  fasting_complete: "⏱️", water_goal: "💧", weight_progress: "⚖️", recipe_cooked: "👨‍🍳",
  meal: "🍽️", general: "✨",
};

export default function Community() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [badges, setBadges] = useState<UserBadge[]>([]);
  const [newPost, setNewPost] = useState("");
  const [newImage, setNewImage] = useState<File | null>(null);
  const [newImagePreview, setNewImagePreview] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [openComments, setOpenComments] = useState<Record<string, Comment[]>>({});
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const fileRef = useRef<HTMLInputElement>(null);

  const loadFeed = async () => {
    if (!user) return;
    const { data: postsData } = await supabase
      .from("community_posts").select("*").order("created_at", { ascending: false }).limit(50);
    if (!postsData) return;

    const userIds = [...new Set(postsData.map(p => p.user_id))];
    const { data: profiles } = await supabase.from("profiles").select("id, name, avatar_url").in("id", userIds);
    const profileMap = new Map((profiles || []).map(p => [p.id, p]));

    const postIds = postsData.map(p => p.id);
    const { data: likes } = await supabase.from("post_likes").select("post_id, user_id").in("post_id", postIds);
    const { data: comments } = await supabase.from("post_comments").select("post_id").in("post_id", postIds);
    const { data: saves } = await supabase.from("saved_posts").select("post_id").eq("user_id", user.id);

    const likeCounts = new Map<string, number>();
    const userLikes = new Set<string>();
    (likes || []).forEach(l => {
      likeCounts.set(l.post_id, (likeCounts.get(l.post_id) || 0) + 1);
      if (l.user_id === user.id) userLikes.add(l.post_id);
    });
    const commentCounts = new Map<string, number>();
    (comments || []).forEach(c => { commentCounts.set(c.post_id, (commentCounts.get(c.post_id) || 0) + 1); });
    const savedSet = new Set((saves || []).map(s => s.post_id));

    setPosts(postsData.map(p => {
      const profile = profileMap.get(p.user_id);
      return {
        ...p,
        image_url: (p as any).image_url || null,
        likes_count: likeCounts.get(p.id) || 0,
        comments_count: commentCounts.get(p.id) || 0,
        user_liked: userLikes.has(p.id),
        user_saved: savedSet.has(p.id),
        user_name: profile?.name || "Usuário",
        user_avatar: profile?.avatar_url || null,
      };
    }));

    const { data: followsData } = await supabase.from("follows").select("following_id").eq("follower_id", user.id);
    setFollowingIds(new Set((followsData || []).map(f => f.following_id)));
  };

  const loadChallenges = async () => {
    if (!user) return;
    const { data: challengesData } = await supabase.from("challenges").select("*").eq("active", true);
    if (!challengesData) return;
    const cIds = challengesData.map(c => c.id);
    const { data: participants } = await supabase.from("challenge_participants").select("*").in("challenge_id", cIds);
    const partCountMap = new Map<string, number>();
    const userParts = new Map<string, any>();
    (participants || []).forEach(p => {
      partCountMap.set(p.challenge_id, (partCountMap.get(p.challenge_id) || 0) + 1);
      if (p.user_id === user.id) userParts.set(p.challenge_id, p);
    });
    setChallenges(challengesData.map(c => ({
      ...c, participant_count: partCountMap.get(c.id) || 0,
      joined: userParts.has(c.id), progress: userParts.get(c.id)?.progress || 0, completed: userParts.get(c.id)?.completed || false,
    })));
  };

  const loadBadges = async () => {
    if (!user) return;
    const { data } = await supabase.from("user_badges").select("*").eq("user_id", user.id).order("earned_at", { ascending: false });
    if (data) setBadges(data as UserBadge[]);
  };

  useEffect(() => { loadFeed(); loadChallenges(); loadBadges(); }, [user]);

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file);
      setNewImage(compressed);
      setNewImagePreview(URL.createObjectURL(compressed));
    } catch {
      setNewImage(file);
      setNewImagePreview(URL.createObjectURL(file));
    }
  };

  const sharePost = async () => {
    if (!user || (!newPost.trim() && !newImage)) return;
    setPosting(true);

    let imageUrl: string | null = null;
    if (newImage) {
      const ext = newImage.name.split(".").pop();
      const path = `${user.id}/post-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("meal-photos").upload(path, newImage);
      if (!upErr) {
        const { data: urlData } = supabase.storage.from("meal-photos").getPublicUrl(path);
        imageUrl = urlData.publicUrl;
      }
    }

    await supabase.from("community_posts").insert({
      user_id: user.id, activity_type: "general", content: newPost.trim() || "📷", visibility: "community",
      image_url: imageUrl,
    } as any);
    setNewPost("");
    setNewImage(null);
    setNewImagePreview(null);
    setPosting(false);
    toast.success("Publicado!");
    loadFeed();
  };

  const toggleLike = async (postId: string, liked: boolean) => {
    if (!user) return;
    if (liked) {
      await supabase.from("post_likes").delete().eq("post_id", postId).eq("user_id", user.id);
    } else {
      await supabase.from("post_likes").insert({ post_id: postId, user_id: user.id });
    }
    loadFeed();
  };

  const toggleSave = async (postId: string, saved: boolean) => {
    if (!user) return;
    if (saved) {
      await supabase.from("saved_posts").delete().eq("post_id", postId).eq("user_id", user.id);
      toast.success("Removido dos salvos");
    } else {
      await supabase.from("saved_posts").insert({ post_id: postId, user_id: user.id });
      toast.success("Post salvo! 📌");
    }
    loadFeed();
  };

  const loadComments = async (postId: string) => {
    const { data } = await supabase.from("post_comments").select("*").eq("post_id", postId).order("created_at");
    if (!data) return;
    const uIds = [...new Set(data.map(c => c.user_id))];
    const { data: profiles } = await supabase.from("profiles").select("id, name, avatar_url").in("id", uIds);
    const pMap = new Map((profiles || []).map(p => [p.id, p]));
    setOpenComments(prev => ({
      ...prev,
      [postId]: data.map(c => ({ ...c, user_name: pMap.get(c.user_id)?.name || "Usuário", user_avatar: pMap.get(c.user_id)?.avatar_url || null })),
    }));
  };

  const toggleComments = (postId: string) => {
    if (openComments[postId]) {
      setOpenComments(prev => { const n = { ...prev }; delete n[postId]; return n; });
    } else {
      loadComments(postId);
    }
  };

  const sendComment = async (postId: string) => {
    if (!user || !commentInputs[postId]?.trim()) return;
    await supabase.from("post_comments").insert({ post_id: postId, user_id: user.id, content: commentInputs[postId].trim() });
    setCommentInputs(prev => ({ ...prev, [postId]: "" }));
    loadComments(postId);
    loadFeed();
  };

  const toggleFollow = async (userId: string) => {
    if (!user) return;
    if (followingIds.has(userId)) {
      await supabase.from("follows").delete().eq("follower_id", user.id).eq("following_id", userId);
    } else {
      await supabase.from("follows").insert({ follower_id: user.id, following_id: userId });
    }
    loadFeed();
  };

  const joinChallenge = async (challengeId: string) => {
    if (!user) return;
    await supabase.from("challenge_participants").insert({ challenge_id: challengeId, user_id: user.id });
    toast.success("Desafio aceito! 💪");
    loadChallenges();
  };

  // Extract meal metadata for rich display
  const renderMealMeta = (post: Post) => {
    const meta = post.metadata;
    if (!meta || post.activity_type !== "meal") return null;
    return (
      <div className="flex flex-wrap gap-1.5 mt-1">
        {meta.calories && <Badge variant="secondary" className="text-[10px]">🔥 {meta.calories} kcal</Badge>}
        {meta.protein && <Badge variant="secondary" className="text-[10px]">P: {Math.round(meta.protein)}g</Badge>}
        {meta.carbs && <Badge variant="secondary" className="text-[10px]">C: {Math.round(meta.carbs)}g</Badge>}
        {meta.fat && <Badge variant="secondary" className="text-[10px]">G: {Math.round(meta.fat)}g</Badge>}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">👥 Comunidade</h1>

      <Tabs defaultValue="feed" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="feed">Feed</TabsTrigger>
          <TabsTrigger value="challenges">Desafios</TabsTrigger>
          <TabsTrigger value="badges">Conquistas</TabsTrigger>
        </TabsList>

        {/* FEED */}
        <TabsContent value="feed" className="space-y-4 mt-4">
          {/* Compose - Facebook style */}
          <Card>
            <CardContent className="p-4 space-y-3">
              <div className="flex gap-3 items-start">
                <Avatar className="h-9 w-9 mt-1">
                  <AvatarFallback>Eu</AvatarFallback>
                </Avatar>
                <Textarea
                  placeholder="No que você está pensando? Compartilhe com a comunidade..."
                  value={newPost}
                  onChange={e => setNewPost(e.target.value)}
                  rows={2}
                  className="resize-none text-sm flex-1"
                />
              </div>

              {/* Image preview */}
              {newImagePreview && (
                <div className="relative">
                  <img src={newImagePreview} alt="Preview" className="w-full max-h-64 object-contain rounded-lg bg-muted/30" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                  <Button size="icon" variant="destructive" className="absolute top-2 right-2 h-7 w-7"
                    onClick={() => { setNewImage(null); setNewImagePreview(null); }}>
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}

              <div className="flex items-center justify-between border-t pt-3">
                <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground" onClick={() => fileRef.current?.click()}>
                  <ImagePlus className="h-4 w-4 text-primary" /> Foto
                </Button>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
                <Button onClick={sharePost} size="sm" disabled={posting || (!newPost.trim() && !newImage)}>
                  <Send className="h-3.5 w-3.5 mr-1.5" /> Publicar
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Posts */}
          {posts.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">O feed está vazio. Seja o primeiro a compartilhar!</p>
              </CardContent>
            </Card>
          ) : (
            posts.map(post => (
              <Card key={post.id}>
                <CardContent className="p-4 space-y-3">
                  {/* Header */}
                  <div className="flex items-center gap-3">
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={post.user_avatar || undefined} />
                      <AvatarFallback>{post.user_name.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold">{post.user_name}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {activityIcons[post.activity_type] || "✨"}{" "}
                        {formatDistanceToNow(new Date(post.created_at), { addSuffix: true, locale: ptBR })}
                      </p>
                    </div>
                    {post.user_id !== user?.id && (
                      <Button size="sm" variant={followingIds.has(post.user_id) ? "secondary" : "outline"}
                        onClick={() => toggleFollow(post.user_id)} className="h-7 text-xs">
                        {followingIds.has(post.user_id) ? <><UserCheck className="h-3 w-3 mr-1" /> Seguindo</> : <><UserPlus className="h-3 w-3 mr-1" /> Seguir</>}
                      </Button>
                    )}
                  </div>

                  {/* Content */}
                  <p className="text-sm whitespace-pre-wrap">{post.content}</p>

                  {/* Meal metadata */}
                  {renderMealMeta(post)}

                  {/* Post image */}
                  {post.image_url && (
                    <div className="relative w-full rounded-lg overflow-hidden bg-muted/30">
                      <img
                        src={post.image_url}
                        alt="Post"
                        className="w-full max-h-[500px] object-contain mx-auto"
                        loading="lazy"
                        onError={(e) => {
                          const img = e.target as HTMLImageElement;
                          img.onerror = null;
                          img.parentElement!.innerHTML = '<div class="flex items-center justify-center h-32 text-muted-foreground text-sm">📷 Imagem indisponível</div>';
                        }}
                      />
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-4 pt-2 border-t">
                    <button onClick={() => toggleLike(post.id, post.user_liked)}
                      className={`flex items-center gap-1.5 text-xs transition-colors ${post.user_liked ? "text-destructive" : "text-muted-foreground hover:text-destructive"}`}>
                      <Heart className={`h-4 w-4 ${post.user_liked ? "fill-current" : ""}`} />
                      {post.likes_count > 0 && post.likes_count}
                    </button>
                    <button onClick={() => toggleComments(post.id)}
                      className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors">
                      <MessageCircle className="h-4 w-4" />
                      {post.comments_count > 0 && post.comments_count}
                    </button>
                    <button onClick={() => toggleSave(post.id, post.user_saved)}
                      className={`flex items-center gap-1.5 text-xs ml-auto transition-colors ${post.user_saved ? "text-primary" : "text-muted-foreground hover:text-primary"}`}>
                      {post.user_saved ? <BookmarkCheck className="h-4 w-4 fill-current" /> : <Bookmark className="h-4 w-4" />}
                      <span className="hidden sm:inline">{post.user_saved ? "Salvo" : "Salvar"}</span>
                    </button>
                  </div>

                  {/* Comments */}
                  {openComments[post.id] && (
                    <div className="space-y-2 pt-2 border-t">
                      {openComments[post.id].map(c => (
                        <div key={c.id} className="flex gap-2">
                          <Avatar className="h-6 w-6">
                            <AvatarImage src={c.user_avatar || undefined} />
                            <AvatarFallback className="text-[10px]">{c.user_name.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <div className="bg-secondary rounded-lg px-3 py-1.5 flex-1">
                            <p className="text-xs font-medium">{c.user_name}</p>
                            <p className="text-xs">{c.content}</p>
                          </div>
                        </div>
                      ))}
                      <div className="flex gap-2">
                        <Input placeholder="Comentar..." className="h-8 text-xs" value={commentInputs[post.id] || ""}
                          onChange={e => setCommentInputs(prev => ({ ...prev, [post.id]: e.target.value }))}
                          onKeyDown={e => e.key === "Enter" && sendComment(post.id)} />
                        <Button size="sm" className="h-8" onClick={() => sendComment(post.id)}><Send className="h-3 w-3" /></Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* CHALLENGES */}
        <TabsContent value="challenges" className="space-y-4 mt-4">
          {challenges.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Trophy className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Nenhum desafio ativo no momento.</p>
              </CardContent>
            </Card>
          ) : (
            challenges.map(c => (
              <Card key={c.id} className={c.completed ? "border-primary/30 bg-primary/5" : ""}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <span className="text-3xl">{c.icon}</span>
                    <div className="flex-1">
                      <h3 className="font-semibold text-sm">{c.title}</h3>
                      {c.description && <p className="text-xs text-muted-foreground">{c.description}</p>}
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="secondary" className="text-[10px]">{c.duration_days} dias</Badge>
                        <span className="text-[10px] text-muted-foreground">{c.participant_count} participantes</span>
                      </div>
                    </div>
                    {c.completed ? (
                      <Badge className="bg-primary text-primary-foreground">✅ Completo</Badge>
                    ) : c.joined ? (
                      <Badge variant="outline">Participando</Badge>
                    ) : (
                      <Button size="sm" onClick={() => joinChallenge(c.id)}>Participar</Button>
                    )}
                  </div>
                  {c.joined && (
                    <div>
                      <div className="flex justify-between text-xs text-muted-foreground mb-1">
                        <span>Progresso</span>
                        <span>{c.progress}/{c.goal_value}</span>
                      </div>
                      <Progress value={(c.progress / Number(c.goal_value)) * 100} className="h-2" />
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* BADGES */}
        <TabsContent value="badges" className="space-y-4 mt-4">
          {badges.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Trophy className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Complete desafios para ganhar conquistas!</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {badges.map(b => (
                <Card key={b.id}>
                  <CardContent className="flex flex-col items-center p-4 text-center">
                    <span className="text-4xl mb-2">{b.badge_icon}</span>
                    <p className="text-sm font-semibold">{b.badge_name}</p>
                    {b.badge_description && <p className="text-[10px] text-muted-foreground">{b.badge_description}</p>}
                    <p className="text-[10px] text-muted-foreground mt-1">{new Date(b.earned_at).toLocaleDateString("pt-BR")}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
