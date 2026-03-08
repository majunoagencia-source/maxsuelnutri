import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { logAdminAction } from "@/lib/adminLogger";
import { Eye, EyeOff, Trash2, Star, Pin, AlertTriangle } from "lucide-react";

interface Post {
  id: string;
  content: string;
  activity_type: string;
  created_at: string;
  status: string;
  featured: boolean;
  pinned: boolean;
  report_count: number;
  user_id: string;
}

export default function AdminModeration() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const { toast } = useToast();

  useEffect(() => { loadPosts(); }, [statusFilter]);

  const loadPosts = async () => {
    let q = supabase.from("community_posts")
      .select("id, content, activity_type, created_at, status, featured, pinned, report_count, user_id")
      .order("created_at", { ascending: false }).limit(100);
    if (statusFilter !== "all") q = q.eq("status", statusFilter);
    const { data } = await q;
    if (data) setPosts(data as Post[]);
  };

  const updatePost = async (id: string, updates: Partial<Post>) => {
    await supabase.from("community_posts").update(updates).eq("id", id);
    await logAdminAction("moderate", "post", id, updates);
    toast({ title: "Post atualizado" });
    loadPosts();
  };

  const deletePost = async (id: string) => {
    if (!confirm("Remover post permanentemente?")) return;
    await supabase.from("community_posts").delete().eq("id", id);
    await logAdminAction("delete", "post", id);
    toast({ title: "Post removido" });
    loadPosts();
  };

  const deleteComment = async (commentId: string) => {
    await supabase.from("post_comments").delete().eq("id", commentId);
    await logAdminAction("delete", "comment", commentId);
    toast({ title: "Comentário removido" });
  };

  const statusColors: Record<string, string> = {
    published: "bg-emerald-100 text-emerald-700",
    review: "bg-yellow-100 text-yellow-700",
    hidden: "bg-secondary text-muted-foreground",
    removed: "bg-red-100 text-red-700",
    reported: "bg-orange-100 text-orange-700",
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">🛡️ Moderação da Comunidade</h1>

      <div className="flex gap-3">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="published">Publicado</SelectItem>
            <SelectItem value="review">Em análise</SelectItem>
            <SelectItem value="hidden">Oculto</SelectItem>
            <SelectItem value="removed">Removido</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        {posts.map((p) => (
          <Card key={p.id} className={p.report_count > 0 ? "border-destructive/30" : ""}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${statusColors[p.status] || statusColors.published}`}>
                      {p.status}
                    </span>
                    {p.featured && <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-700">⭐ Destaque</span>}
                    {p.pinned && <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">📌 Fixado</span>}
                    {p.report_count > 0 && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700 flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" /> {p.report_count} denúncias
                      </span>
                    )}
                  </div>
                  <p className="text-sm">{p.content}</p>
                  <p className="text-xs text-muted-foreground mt-1">{p.activity_type} · {new Date(p.created_at).toLocaleString("pt-BR")}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Select defaultValue={p.status} onValueChange={(v) => updatePost(p.id, { status: v })}>
                    <SelectTrigger className="w-[120px] h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="published">Publicado</SelectItem>
                      <SelectItem value="review">Em análise</SelectItem>
                      <SelectItem value="hidden">Oculto</SelectItem>
                      <SelectItem value="removed">Removido</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => updatePost(p.id, { featured: !p.featured })}>
                    <Star className={`h-4 w-4 ${p.featured ? "text-yellow-500 fill-yellow-500" : ""}`} />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => updatePost(p.id, { pinned: !p.pinned })}>
                    <Pin className={`h-4 w-4 ${p.pinned ? "text-blue-500" : ""}`} />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => deletePost(p.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {posts.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">Nenhuma publicação</p>}
      </div>
    </div>
  );
}
