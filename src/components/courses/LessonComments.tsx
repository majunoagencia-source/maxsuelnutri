import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Comment {
  id: string;
  comment_text: string;
  created_at: string;
  user_id: string;
  profile?: { name: string; avatar_url: string | null };
}

interface Props {
  lessonId: string;
  userId: string;
}

export function LessonComments({ lessonId, userId }: Props) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadComments();
  }, [lessonId]);

  const loadComments = async () => {
    const { data } = await supabase
      .from("lesson_comments")
      .select("*")
      .eq("lesson_id", lessonId)
      .order("created_at", { ascending: false });

    if (data) {
      // Load profiles for each comment
      const userIds = [...new Set(data.map((c) => c.user_id))];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, name, avatar_url")
        .in("id", userIds);

      const profileMap = new Map(profiles?.map((p) => [p.id, p]) || []);
      setComments(
        data.map((c) => ({
          ...c,
          profile: profileMap.get(c.user_id) || { name: "Aluno", avatar_url: null },
        }))
      );
    }
  };

  const handleSubmit = async () => {
    if (!text.trim()) return;
    setLoading(true);
    const { error } = await supabase.from("lesson_comments").insert({
      lesson_id: lessonId,
      user_id: userId,
      comment_text: text.trim(),
    });
    if (error) {
      toast.error("Erro ao enviar comentário");
    } else {
      setText("");
      toast.success("Comentário enviado!");
      loadComments();
    }
    setLoading(false);
  };

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <p className="text-sm font-semibold flex items-center gap-1">
          <MessageCircle className="h-4 w-4" /> Comentários ({comments.length})
        </p>

        {/* Input */}
        <div className="flex gap-2">
          <Textarea
            placeholder="Deixe seu comentário sobre esta aula..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="min-h-[60px] text-sm"
          />
          <Button
            size="icon"
            disabled={!text.trim() || loading}
            onClick={handleSubmit}
            className="shrink-0 self-end"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>

        {/* List */}
        <div className="space-y-3 max-h-[300px] overflow-y-auto">
          {comments.map((c) => (
            <div key={c.id} className="flex gap-2">
              <Avatar className="h-7 w-7 shrink-0">
                <AvatarImage src={c.profile?.avatar_url || undefined} />
                <AvatarFallback className="text-[10px] bg-secondary">
                  {(c.profile?.name || "A")[0].toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-semibold">{c.profile?.name || "Aluno"}</span>
                  <span className="text-[10px] text-muted-foreground">
                    {format(new Date(c.created_at), "dd MMM, HH:mm", { locale: ptBR })}
                  </span>
                </div>
                <p className="text-sm text-foreground/90">{c.comment_text}</p>
              </div>
            </div>
          ))}
          {comments.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-2">
              Nenhum comentário ainda. Seja o primeiro!
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
