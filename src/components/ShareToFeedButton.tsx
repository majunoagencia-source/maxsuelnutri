import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Share2, ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { compressImage } from "@/lib/imageCompression";

interface ShareToFeedButtonProps {
  activityType: string;
  defaultContent: string;
  metadata?: Record<string, any>;
  photoUrl?: string | null;
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm" | "icon";
}

export function ShareToFeedButton({ activityType, defaultContent, metadata, photoUrl, variant = "outline", size = "sm" }: ShareToFeedButtonProps) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState(defaultContent);
  const [visibility, setVisibility] = useState("community");
  const [sharing, setSharing] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(photoUrl || null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file);
      setImageFile(compressed);
      setImagePreview(URL.createObjectURL(compressed));
    } catch {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleShare = async () => {
    if (!user || !content.trim()) return;
    setSharing(true);

    let finalImageUrl = photoUrl || null;

    // Upload new image if selected
    if (imageFile) {
      const ext = imageFile.name.split(".").pop();
      const path = `${user.id}/post-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("meal-photos").upload(path, imageFile);
      if (!upErr) {
        const { data: urlData } = supabase.storage.from("meal-photos").getPublicUrl(path);
        finalImageUrl = urlData.publicUrl;
      }
    }

    const { error } = await supabase.from("community_posts").insert({
      user_id: user.id,
      activity_type: activityType,
      content: content.trim(),
      visibility,
      metadata: metadata || {},
      image_url: finalImageUrl,
    } as any);
    setSharing(false);
    if (error) {
      toast.error("Erro ao compartilhar");
    } else {
      toast.success("Compartilhado no feed! 🎉");
      setOpen(false);
      setImageFile(null);
      setImagePreview(null);
    }
  };

  return (
    <>
      <Button variant={variant} size={size} onClick={() => { setContent(defaultContent); setImagePreview(photoUrl || null); setImageFile(null); setOpen(true); }} className="gap-1.5">
        <Share2 className="h-3.5 w-3.5" />
        <span className="text-xs">Compartilhar</span>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Compartilhar no Feed</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Textarea value={content} onChange={e => setContent(e.target.value)} rows={3} placeholder="Adicione uma mensagem..." maxLength={500} />

            {/* Image preview */}
            {imagePreview && (
              <div className="relative">
                <img src={imagePreview} alt="Preview" className="w-full max-h-48 object-contain rounded-lg bg-muted/30" />
                <Button size="icon" variant="destructive" className="absolute top-1 right-1 h-6 w-6"
                  onClick={() => { setImagePreview(null); setImageFile(null); }}>
                  <X className="h-3 w-3" />
                </Button>
              </div>
            )}

            {!imagePreview && (
              <Button variant="outline" size="sm" className="w-full gap-2" onClick={() => fileRef.current?.click()}>
                <ImagePlus className="h-4 w-4" /> Adicionar foto
              </Button>
            )}
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />

            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Visibilidade</label>
              <Select value={visibility} onValueChange={setVisibility}>
                <SelectTrigger><SelectValue /></SelectTrigger>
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
