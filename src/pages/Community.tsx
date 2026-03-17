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
import { Heart, MessageCircle, Trophy, Users, Send, UserPlus, UserCheck, ImagePlus, X, Bookmark, BookmarkCheck, Reply, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { PostReactions } from "@/components/community/PostReactions";
import { WeeklyRanking } from "@/components/community/WeeklyRanking";

interface Post {
  id: string; user_id: string; activity_type: string; content: string;
  created_at: string; likes_count: number; comments_count: number;
  user_liked: boolean; user_saved: boolean; user_name: string; user_avatar: string | null;
  image_url: string | null; metadata: any;
  reactions: { reaction_type: string; count: number; user_reacted: boolean }[];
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
  parent_comment_id: string | null;
  likes_count: number; user_liked: boolean;
  replies?: Comment[];
}

interface MyProfile {
  name: string;
  avatar_url: string | null;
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
  const [myProfile, setMyProfile] = useState<MyProfile | null>(null);
  const [replyingTo, setReplyingTo] = useState<Record<string, { commentId: string; userName: string } | null>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  const loadMyProfile = async () => {
    if (!user) return;
    const { data } = await supabase.from("profiles").select("name, avatar_url").eq("id", user.id).single();
    if (data) setMyProfile(data);
  };

  const loadFeed = async () => {
    if (!user) return;
    const { data: postsData } = await supabase
      .from("community_posts").select("*").order("created_at", { ascending: false }).limit(50);
    if (!postsData) return;

    const userIds = [...new Set(postsData.map(p => p.user_id))];
    const { data: profiles } = await supabase.from("profiles").select("id, name, avatar_url").in("id", userIds);
    const profileMap = new Map((profiles || []).map(p => [p.id, p]));

    const postIds = postsData.map(p => p.id);
    const [likesRes, commentsRes, savesRes, reactionsRes] = await Promise.all([
      supabase.from("post_likes").select("post_id, user_id").in("post_id", postIds),
      supabase.from("post_comments").select("post_id").in("post_id", postIds),
      supabase.from("saved_posts").select("post_id").eq("user_id", user.id),
      supabase.from("post_reactions").select("post_id, user_id, reaction_type").in("post_id", postIds),
    ]);

    const likes = likesRes.data || [];
    const comments = commentsRes.data || [];
    const saves = savesRes.data || [];
    const reactions = reactionsRes.data || [];

    const likeCounts = new Map<string, number>();
    const userLikes = new Set<string>();
    likes.forEach(l => {
      likeCounts.set(l.post_id, (likeCounts.get(l.post_id) || 0) + 1);
      if (l.user_id === user.id) userLikes.add(l.post_id);
    });
    const commentCounts = new Map<string, number>();
    comments.forEach(c => { commentCounts.set(c.post_id, (commentCounts.get(c.post_id) || 0) + 1); });
    const savedSet = new Set(saves.map(s => s.post_id));

    // Build reactions per post
    const reactionsPerPost = new Map<string, Map<string, { count: number; userReacted: boolean }>>();
    reactions.forEach(r => {
      if (!reactionsPerPost.has(r.post_id)) reactionsPerPost.set(r.post_id, new Map());
      const postReactions = reactionsPerPost.get(r.post_id)!;
      if (!postReactions.has(r.reaction_type)) postReactions.set(r.reaction_type, { count: 0, userReacted: false });
      const entry = postReactions.get(r.reaction_type)!;
      entry.count++;
      if (r.user_id === user.id) entry.userReacted = true;
    });

    setPosts(postsData.map(p => {
      const profile = profileMap.get(p.user_id);
      const postReactions = reactionsPerPost.get(p.id);
      const reactionsList = postReactions
        ? [...postReactions.entries()].map(([type, data]) => ({ reaction_type: type, count: data.count, user_reacted: data.userReacted }))
        : [];
      return {
        ...p,
        image_url: p.image_url || null,
        likes_count: likeCounts.get(p.id) || 0,
        comments_count: commentCounts.get(p.id) || 0,
        user_liked: userLikes.has(p.id),
        user_saved: savedSet.has(p.id),
        user_name: profile?.name || p.author_name || "Usuário",
        user_avatar: profile?.avatar_url || p.author_avatar || null,
        reactions: reactionsList,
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

  useEffect(() => { loadMyProfile(); loadFeed(); loadChallenges(); loadBadges(); }, [user]);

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
      user_id: user.id,
      activity_type: "general",
      content: newPost.trim() || "📷",
      visibility: "community",
      image_url: imageUrl,
      author_name: myProfile?.name || "Usuário",
      author_avatar: myProfile?.avatar_url || null,
    });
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
    if (!user) return;
    const { data } = await supabase.from("post_comments").select("*").eq("post_id", postId).order("created_at");
    if (!data) return;
    const uIds = [...new Set(data.map(c => c.user_id))];
    const { data: profiles } = await supabase.from("profiles").select("id, name, avatar_url").in("id", uIds);
    const pMap = new Map((profiles || []).map(p => [p.id, p]));

    // Load comment likes
    const commentIds = data.map(c => c.id);
    const { data: cLikes } = await supabase.from("comment_likes").select("comment_id, user_id").in("comment_id", commentIds);
    const cLikeCounts = new Map<string, number>();
    const userCLikes = new Set<string>();
    (cLikes || []).forEach(l => {
      cLikeCounts.set(l.comment_id, (cLikeCounts.get(l.comment_id) || 0) + 1);
      if (l.user_id === user.id) userCLikes.add(l.comment_id);
    });

    const allComments: Comment[] = data.map(c => ({
      ...c,
      parent_comment_id: (c as any).parent_comment_id || null,
      user_name: pMap.get(c.user_id)?.name || "Usuário",
      user_avatar: pMap.get(c.user_id)?.avatar_url || null,
      likes_count: cLikeCounts.get(c.id) || 0,
      user_liked: userCLikes.has(c.id),
    }));

    // Organize into threads: top-level + replies
    const topLevel = allComments.filter(c => !c.parent_comment_id);
    const repliesMap = new Map<string, Comment[]>();
    allComments.filter(c => c.parent_comment_id).forEach(c => {
      const arr = repliesMap.get(c.parent_comment_id!) || [];
      arr.push(c);
      repliesMap.set(c.parent_comment_id!, arr);
    });
    topLevel.forEach(c => { c.replies = repliesMap.get(c.id) || []; });

    setOpenComments(prev => ({ ...prev, [postId]: topLevel }));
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
    const parentId = replyingTo[postId]?.commentId || null;
    await supabase.from("post_comments").insert({
      post_id: postId,
      user_id: user.id,
      content: commentInputs[postId].trim(),
      ...(parentId ? { parent_comment_id: parentId } : {}),
    } as any);
    setCommentInputs(prev => ({ ...prev, [postId]: "" }));
    setReplyingTo(prev => ({ ...prev, [postId]: null }));
    loadComments(postId);
    loadFeed();
  };

  const toggleCommentLike = async (commentId: string, liked: boolean, postId: string) => {
    if (!user) return;
    if (liked) {
      await supabase.from("comment_likes").delete().eq("comment_id", commentId).eq("user_id", user.id);
    } else {
      await supabase.from("comment_likes").insert({ comment_id: commentId, user_id: user.id });
    }
    loadComments(postId);
  };

  const startReply = (postId: string, commentId: string, userName: string) => {
    setReplyingTo(prev => ({ ...prev, [postId]: { commentId, userName } }));
    setCommentInputs(prev => ({ ...prev, [postId]: `@${userName} ` }));
  };

  const cancelReply = (postId: string) => {
    setReplyingTo(prev => ({ ...prev, [postId]: null }));
    setCommentInputs(prev => ({ ...prev, [postId]: "" }));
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

  const renderComment = (c: Comment, postId: string, isReply = false) => (
    <div key={c.id} className={`flex gap-2 ${isReply ? "ml-8" : ""}`}>
      <Avatar className="h-6 w-6 shrink-0">
        <AvatarImage src={c.user_avatar || undefined} />
        <AvatarFallback className="text-[10px]">{c.user_name.charAt(0).toUpperCase()}</AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="bg-secondary rounded-lg px-3 py-1.5">
          <p className="text-xs font-medium">{c.user_name}</p>
          <p className="text-xs">{c.content}</p>
        </div>
        <div className="flex items-center gap-3 mt-0.5 px-1">
          <span className="text-[10px] text-muted-foreground">
            {formatDistanceToNow(new Date(c.created_at), { addSuffix: true, locale: ptBR })}
          </span>
          <button
            onClick={() => toggleCommentLike(c.id, c.user_liked, postId)}
            className={`flex items-center gap-1 text-[10px] transition-colors ${c.user_liked ? "text-primary font-semibold" : "text-muted-foreground hover:text-primary"}`}
          >
            <ThumbsUp className="h-3 w-3" />
            {c.likes_count > 0 && c.likes_count}
          </button>
          {!isReply && (
            <button
              onClick={() => startReply(postId, c.id, c.user_name)}
              className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-primary transition-colors"
            >
              <Reply className="h-3 w-3" /> Responder
            </button>
          )}
        </div>
        {/* Replies */}
        {c.replies && c.replies.length > 0 && (
          <div className="mt-1 space-y-1.5">
            {c.replies.map(r => renderComment(r, postId, true))}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">👥 Comunidade</h1>

      <Tabs defaultValue="feed" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="feed">Feed</TabsTrigger>
          <TabsTrigger value="ranking">Ranking</TabsTrigger>
          <TabsTrigger value="challenges">Desafios</TabsTrigger>
          <TabsTrigger value="badges">Conquistas</TabsTrigger>
        </TabsList>

        {/* FEED */}
        <TabsContent value="feed" className="space-y-4 mt-4">
          {/* Compose */}
          <Card>
            <CardContent className="p-4 space-y-3">
              <div className="flex gap-3 items-start">
                <Avatar className="h-9 w-9 mt-1">
                  <AvatarImage src={myProfile?.avatar_url || undefined} />
                  <AvatarFallback>{myProfile?.name?.charAt(0)?.toUpperCase() || "Eu"}</AvatarFallback>
                </Avatar>
                <Textarea
                  placeholder="No que você está pensando? Compartilhe com a comunidade..."
                  value={newPost}
                  onChange={e => setNewPost(e.target.value)}
                  rows={2}
                  className="resize-none text-sm flex-1"
                />
              </div>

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

                  {renderMealMeta(post)}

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

                  {/* Reactions */}
                  <PostReactions postId={post.id} reactions={post.reactions} onReactionChange={loadFeed} />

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
                    <div className="space-y-2.5 pt-2 border-t">
                      {openComments[post.id].map(c => renderComment(c, post.id))}

                      {/* Reply indicator */}
                      {replyingTo[post.id] && (
                        <div className="flex items-center gap-2 px-2 py-1 bg-muted/50 rounded text-xs text-muted-foreground">
                          <Reply className="h-3 w-3" />
                          <span>Respondendo a <strong>{replyingTo[post.id]!.userName}</strong></span>
                          <button onClick={() => cancelReply(post.id)} className="ml-auto text-destructive hover:text-destructive/80">
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      )}

                      <div className="flex gap-2">
                        <Avatar className="h-7 w-7 shrink-0">
                          <AvatarImage src={myProfile?.avatar_url || undefined} />
                          <AvatarFallback className="text-[10px]">{myProfile?.name?.charAt(0)?.toUpperCase() || "E"}</AvatarFallback>
                        </Avatar>
                        <Input
                          placeholder={replyingTo[post.id] ? "Escreva sua resposta..." : "Comentar..."}
                          className="h-8 text-xs flex-1"
                          value={commentInputs[post.id] || ""}
                          onChange={e => setCommentInputs(prev => ({ ...prev, [post.id]: e.target.value }))}
                          onKeyDown={e => e.key === "Enter" && sendComment(post.id)}
                        />
                        <Button size="sm" className="h-8" onClick={() => sendComment(post.id)}>
                          <Send className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* RANKING */}
        <TabsContent value="ranking" className="space-y-4 mt-4">
          <WeeklyRanking />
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
