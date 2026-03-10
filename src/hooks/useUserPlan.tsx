import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type PlanType = "free" | "premium" | "vip" | "aluno";

export function useUserPlan() {
  const { user } = useAuth();
  const [planType, setPlanType] = useState<PlanType>("free");
  const [loading, setLoading] = useState(true);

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

  const isVip = planType !== "free";

  return { planType, isVip, loading };
}
