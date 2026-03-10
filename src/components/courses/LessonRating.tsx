import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Star } from "lucide-react";
import { toast } from "sonner";

interface Props {
  lessonId: string;
  userId: string;
}

export function LessonRating({ lessonId, userId }: Props) {
  const [myRating, setMyRating] = useState(0);
  const [avgRating, setAvgRating] = useState(0);
  const [totalRatings, setTotalRatings] = useState(0);
  const [hover, setHover] = useState(0);

  useEffect(() => {
    loadRatings();
  }, [lessonId]);

  const loadRatings = async () => {
    const [myRes, allRes] = await Promise.all([
      supabase
        .from("lesson_ratings")
        .select("rating")
        .eq("lesson_id", lessonId)
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("lesson_ratings")
        .select("rating")
        .eq("lesson_id", lessonId),
    ]);

    if (myRes.data) setMyRating(myRes.data.rating);
    if (allRes.data && allRes.data.length > 0) {
      const sum = allRes.data.reduce((acc, r) => acc + r.rating, 0);
      setAvgRating(sum / allRes.data.length);
      setTotalRatings(allRes.data.length);
    }
  };

  const handleRate = async (value: number) => {
    setMyRating(value);
    const { error } = await supabase.from("lesson_ratings").upsert(
      { lesson_id: lessonId, user_id: userId, rating: value, updated_at: new Date().toISOString() },
      { onConflict: "lesson_id,user_id" }
    );
    if (error) {
      toast.error("Erro ao avaliar");
    } else {
      toast.success("Avaliação salva!");
      loadRatings();
    }
  };

  return (
    <Card>
      <CardContent className="p-4 space-y-2">
        <p className="text-sm font-semibold">⭐ Avalie esta aula</p>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              onClick={() => handleRate(star)}
              onMouseEnter={() => setHover(star)}
              onMouseLeave={() => setHover(0)}
              className="transition-transform hover:scale-110"
            >
              <Star
                className={`h-7 w-7 transition-colors ${
                  star <= (hover || myRating)
                    ? "fill-accent text-accent"
                    : "text-muted-foreground/30"
                }`}
              />
            </button>
          ))}
          <span className="text-xs text-muted-foreground ml-2">
            {totalRatings > 0
              ? `${avgRating.toFixed(1)} ★ (${totalRatings} avaliação${totalRatings !== 1 ? "ões" : ""})`
              : "Sem avaliações ainda"}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
