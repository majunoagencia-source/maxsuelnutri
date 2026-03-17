import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SmilePlus } from "lucide-react";

const REACTION_EMOJIS = [
  { type: "like", emoji: "❤️" },
  { type: "fire", emoji: "🔥" },
  { type: "clap", emoji: "👏" },
  { type: "muscle", emoji: "💪" },
  { type: "party", emoji: "🎉" },
  { type: "wow", emoji: "😮" },
];

interface Reaction {
  reaction_type: string;
  count: number;
  user_reacted: boolean;
}

interface Props {
  postId: string;
  reactions: Reaction[];
  onReactionChange: () => void;
}

export function PostReactions({ postId, reactions, onReactionChange }: Props) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  const toggleReaction = async (type: string) => {
    if (!user) return;
    const existing = reactions.find(r => r.reaction_type === type && r.user_reacted);

    if (existing) {
      await supabase.from("post_reactions").delete()
        .eq("post_id", postId).eq("user_id", user.id).eq("reaction_type", type);
    } else {
      await supabase.from("post_reactions").insert({
        post_id: postId,
        user_id: user.id,
        reaction_type: type,
      });
    }
    setOpen(false);
    onReactionChange();
  };

  const activeReactions = reactions.filter(r => r.count > 0);

  return (
    <div className="flex items-center gap-1 flex-wrap">
      {activeReactions.map(r => {
        const emoji = REACTION_EMOJIS.find(e => e.type === r.reaction_type)?.emoji || "❤️";
        return (
          <button
            key={r.reaction_type}
            onClick={() => toggleReaction(r.reaction_type)}
            className={`flex items-center gap-0.5 text-xs px-1.5 py-0.5 rounded-full transition-colors ${
              r.user_reacted
                ? "bg-primary/15 text-primary border border-primary/30"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            <span>{emoji}</span>
            <span className="font-medium">{r.count}</span>
          </button>
        );
      })}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors px-1.5 py-0.5 rounded-full hover:bg-muted">
            <SmilePlus className="h-3.5 w-3.5" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-2" side="top">
          <div className="flex gap-1">
            {REACTION_EMOJIS.map(r => (
              <button
                key={r.type}
                onClick={() => toggleReaction(r.type)}
                className={`text-xl p-1 rounded hover:bg-muted transition-colors ${
                  reactions.find(rx => rx.reaction_type === r.type && rx.user_reacted) ? "bg-primary/15" : ""
                }`}
              >
                {r.emoji}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
