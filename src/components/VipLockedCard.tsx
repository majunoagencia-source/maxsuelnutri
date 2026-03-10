import { ReactNode, useState } from "react";
import { Lock, Crown } from "lucide-react";
import { VipGateDialog } from "@/components/VipGateDialog";

interface Props {
  children: ReactNode;
  label?: string;
}

export function VipLockedCard({ children, label = "Exclusivo para membros" }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div
        className="relative cursor-pointer group"
        onClick={() => setOpen(true)}
      >
        {/* Content rendered but greyed out */}
        <div className="pointer-events-none select-none opacity-40 grayscale">
          {children}
        </div>
        {/* Overlay */}
        <div className="absolute inset-0 flex flex-col items-center justify-center rounded-lg bg-background/60 backdrop-blur-[2px] transition-colors group-hover:bg-background/70">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/20 mb-2">
            <Lock className="h-5 w-5 text-accent" />
          </div>
          <span className="flex items-center gap-1 text-sm font-semibold text-foreground">
            <Crown className="h-4 w-4 text-accent" /> {label}
          </span>
          <span className="text-xs text-muted-foreground mt-1">Toque para saber mais</span>
        </div>
      </div>
      <VipGateDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
