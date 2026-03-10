import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Heart } from "lucide-react";
import { toast } from "sonner";

interface Props {
  lessonId: string;
  userId: string;
}

export function LessonLikes({ lessonId, userId }: Props) {
  const [liked, setLiked] = useState(false);
  const [count, setCount] = useState(0);

  useEffect(() => {
    loadLikes();
  }, [lessonId]);

  const loadLikes = async () => {
    const [myRes, countRes] = await Promise.all([
      supabase
        .from("lesson_likes")
        .select("id")
        .eq("lesson_id", lessonId)
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("lesson_likes")
        .select("id", { count: "exact", head: true })
        .eq("lesson_id", lessonId),
    ]);
    setLiked(!!myRes.data);
    setCount(countRes.count || 0);
  };

  const toggle = async () => {
    if (liked) {
      await supabase.from("lesson_likes").delete().eq("lesson_id", lessonId).eq("user_id", userId);
      setLiked(false);
      setCount((c) => Math.max(0, c - 1));
    } else {
      const { error } = await supabase.from("lesson_likes").insert({ lesson_id: lessonId, user_id: userId });
      if (error) {
        toast.error("Erro ao curtir");
        return;
      }
      setLiked(true);
      setCount((c) => c + 1);
    }
  };

  return (
    <Button
      variant={liked ? "default" : "outline"}
      size="sm"
      className="gap-2"
      onClick={toggle}
    >
      <Heart className={`h-4 w-4 ${liked ? "fill-current" : ""}`} />
      {count > 0 ? count : ""} {liked ? "Curtido" : "Curtir"}
    </Button>
  );
}
