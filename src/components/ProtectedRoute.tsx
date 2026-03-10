import { useAuth } from "@/hooks/useAuth";
import { useUserPlan } from "@/hooks/useUserPlan";
import { Navigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PendingApproval } from "@/components/PendingApproval";

interface Props {
  children: React.ReactNode;
  adminOnly?: boolean;
  vipOnly?: boolean;
}

export function ProtectedRoute({ children, adminOnly = false, vipOnly = false }: Props) {
  const { user, loading, isAdmin } = useAuth();
  const { isVip, loading: planLoading } = useUserPlan();
  const [isActive, setIsActive] = useState<boolean | null>(null);
  const [checkingActive, setCheckingActive] = useState(true);

  useEffect(() => {
    if (!user) {
      setCheckingActive(false);
      return;
    }

    const checkActive = async () => {
      // Admins are always active
      if (isAdmin) {
        setIsActive(true);
        setCheckingActive(false);
        return;
      }

      const { data } = await supabase
        .from("profiles")
        .select("active")
        .eq("id", user.id)
        .maybeSingle();

      setIsActive(data?.active ?? false);
      setCheckingActive(false);
    };

    checkActive();
  }, [user, isAdmin]);

  if (loading || planLoading || checkingActive) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!user) return <Navigate to="/auth" replace />;

  // Show pending approval screen for inactive users (not admins)
  if (!isActive && !isAdmin) {
    return <PendingApproval />;
  }

  if (adminOnly && !isAdmin) return <Navigate to="/" replace />;

  if (vipOnly && !isVip) {
    return <Navigate to="/courses" replace />;
  }

  return <>{children}</>;
}
