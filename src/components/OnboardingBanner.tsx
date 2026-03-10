import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { UserCircle, ArrowRight } from "lucide-react";

export function OnboardingBanner() {
  const { user } = useAuth();
  const [needsSetup, setNeedsSetup] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("current_weight, height_cm, age, sex, main_goal")
      .eq("id", user.id)
      .single()
      .then(({ data }) => {
        if (data) {
          const incomplete = !data.current_weight || !data.height_cm || !data.age || !data.sex || data.sex === "other";
          setNeedsSetup(incomplete);
        }
      });
  }, [user]);

  if (!needsSetup) return null;

  return (
    <Card className="border-primary/30 bg-primary/5">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="rounded-full bg-primary/20 p-2 shrink-0">
            <UserCircle className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1 space-y-2">
            <p className="text-sm font-semibold">Complete seu perfil para começar!</p>
            <p className="text-xs text-muted-foreground">
              Precisamos de seus dados (peso, altura, idade) para calcular suas metas nutricionais personalizadas.
            </p>
            <Button asChild size="sm" className="gap-1.5">
              <Link to="/profile">
                Completar perfil <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}