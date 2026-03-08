import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Share2 } from "lucide-react";
import { toast } from "sonner";

interface ShareToFeedButtonProps {
  activityType: string;
  defaultContent: string;
  metadata?: Record<string, any>;
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm" | "icon";
}

export function ShareToFeedButton({ activityType, defaultContent, metadata, variant = "outline", size = "sm" }: ShareToFeedButtonProps) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState(defaultContent);
  const [visibility, setVisibility] = useState("community");
  const [sharing, setSharing] = useState(false);

  const handleShare = async () => {
    if (!user || !content.trim()) return;
    setSharing(true);
    const { error } = await supabase.from("community_posts").insert({
      user_id: user.id,
      activity_type: activityType,
      content: content.trim(),
      visibility,
      metadata: metadata || {},
    });
    setSharing(false);
    if (error) {
      toast.error("Erro ao compartilhar");
    } else {
      toast.success("Compartilhado no feed! 🎉");
      setOpen(false);
    }
  };

  return (
    <>
      <Button variant={variant} size={size} onClick={() => { setContent(defaultContent); setOpen(true); }} className="gap-1.5">
        <Share2 className="h-3.5 w-3.5" />
        <span className="text-xs">Compartilhar</span>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Compartilhar no Feed</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              rows={3}
              placeholder="Adicione uma mensagem..."
              maxLength={500}
            />
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Visibilidade</label>
              <Select value={visibility} onValueChange={setVisibility}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="community">🌍 Comunidade</SelectItem>
                  <SelectItem value="friends">👥 Apenas amigos</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleShare} disabled={sharing || !content.trim()} className="w-full">
              {sharing ? "Publicando..." : "Publicar"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
