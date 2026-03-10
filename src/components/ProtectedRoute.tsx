import { useAuth } from "@/hooks/useAuth";
import { useUserPlan } from "@/hooks/useUserPlan";
import { Navigate } from "react-router-dom";
import { useState } from "react";
import { VipGateDialog } from "@/components/VipGateDialog";

interface Props {
  children: React.ReactNode;
  adminOnly?: boolean;
  vipOnly?: boolean;
}

export function ProtectedRoute({ children, adminOnly = false, vipOnly = false }: Props) {
  const { user, loading, isAdmin } = useAuth();
  const { isVip, loading: planLoading } = useUserPlan();
  const [showVipDialog, setShowVipDialog] = useState(false);

  if (loading || planLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!user) return <Navigate to="/auth" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />;

  // If route is VIP-only and user is free, redirect to courses (their home)
  if (vipOnly && !isVip) {
    return <Navigate to="/courses" replace />;
  }

  return <>{children}</>;
}
