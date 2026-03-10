import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type PlanType = "free" | "premium" | "vip" | "aluno";

export function useUserPlan() {
  const { user } = useAuth();
  const [planType, setPlanType] = useState<PlanType>("free");
  const [loading, setLoading] = useState(true);

  // Guest = anonymous user (no email) or legacy @guest.elonutri.app
  const isGuest = !user?.email || !!user?.email?.endsWith("@guest.elonutri.app");

  useEffect(() => {
    if (!user) {
      setPlanType("free");
      setLoading(false);
      return;
    }

    const fetchPlan = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("plan_type")
        .eq("id", user.id)
        .maybeSingle();

      if (data?.plan_type) {
        setPlanType(data.plan_type as PlanType);
      }
      setLoading(false);
    };

    fetchPlan();
  }, [user]);

  // VIP = any registered user who is NOT a guest
  // Guests only get open lessons + recipes
  const isVip = !isGuest;

  return { planType, isVip, isGuest, loading };
}
