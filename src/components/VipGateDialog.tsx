import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Crown, MessageCircle } from "lucide-react";

const WHATSAPP_NUMBER = "5511999999999"; // TODO: substituir pelo número real
const WHATSAPP_MESSAGE = encodeURIComponent(
  "Olá! Quero ter acesso VIP ao app Elo Nutri. Como faço para assinar?"
);
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${WHATSAPP_MESSAGE}`;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function VipGateDialog({ open, onOpenChange }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm text-center">
        <DialogHeader className="items-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent/20 mb-2">
            <Crown className="h-8 w-8 text-accent" />
          </div>
          <DialogTitle className="text-xl">Conteúdo Exclusivo VIP</DialogTitle>
          <DialogDescription className="text-sm">
            Este conteúdo é exclusivo para membros assinantes. Tenha acesso
            completo a todas as funcionalidades do app, incluindo diário
            alimentar, receitas premium, comunidade e muito mais!
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 pt-2">
          <Button
            className="w-full gap-2 text-base"
            size="lg"
            onClick={() => window.open(WHATSAPP_URL, "_blank")}
          >
            <MessageCircle className="h-5 w-5" />
            Quero acesso VIP
          </Button>
          <p className="text-xs text-muted-foreground">
            Fale conosco pelo WhatsApp e comece hoje mesmo!
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
