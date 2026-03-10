import { ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, BookOpen, TrendingUp, User, Shield, Users, GraduationCap, LogOut, Settings, UtensilsCrossed } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useUserPlan } from "@/hooks/useUserPlan";
import { VipLockedCard } from "@/components/VipLockedCard";
import { useState } from "react";
import { VipGateDialog } from "@/components/VipGateDialog";

const allNavItems = [
  { to: "/", icon: LayoutDashboard, label: "Dashboard", vipOnly: true },
  { to: "/courses", icon: GraduationCap, label: "Aulas", vipOnly: false },
  { to: "/recipes", icon: UtensilsCrossed, label: "Receitas", vipOnly: false },
  { to: "/diary", icon: BookOpen, label: "Diário", vipOnly: true },
  { to: "/community", icon: Users, label: "Comunidade", vipOnly: true },
  { to: "/evolution", icon: TrendingUp, label: "Evolução", vipOnly: true },
];

export function Layout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAdmin, signOut } = useAuth();
  const { isVip } = useUserPlan();
  const [vipDialogOpen, setVipDialogOpen] = useState(false);

  const handleLogout = async () => {
    await signOut();
    navigate("/auth");
  };

  // Desktop items
  const desktopItems = [
    ...allNavItems,
    { to: "/profile", icon: User, label: "Perfil", vipOnly: true },
    ...(isAdmin ? [{ to: "/admin", icon: Shield, label: "Admin", vipOnly: false }] : []),
  ];

  // Mobile: 5 slots
  const mobileItems = [
    allNavItems[0], // Dashboard
    allNavItems[1], // Aulas
    allNavItems[2], // Receitas
    allNavItems[4], // Comunidade
    { to: "/profile", icon: User, label: "Perfil", vipOnly: true },
  ];

  const handleNavClick = (e: React.MouseEvent, item: { to: string; vipOnly: boolean }) => {
    if (item.vipOnly && !isVip) {
      e.preventDefault();
      setVipDialogOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Desktop header */}
      <header className="hidden md:flex items-center justify-between border-b bg-card px-6 py-3">
        <Link to={isVip ? "/" : "/courses"} className="flex items-center gap-2">
          <img src="/pwa-icon-192.png" alt="Elo Nutri" className="h-12 w-12 rounded-lg" />
          <span className="text-xl font-bold text-primary">Elo Nutri</span>
        </Link>
        <nav className="flex gap-1 items-center">
          {desktopItems.map((item) => {
            const active = location.pathname === item.to;
            const locked = item.vipOnly && !isVip;
            return (
              <Link
                key={item.to}
                to={locked ? "#" : item.to}
                onClick={(e) => handleNavClick(e, item)}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                  locked
                    ? "text-muted-foreground/50 cursor-not-allowed"
                    : active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-secondary"
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
                {locked && <span className="text-[10px] ml-1 text-accent">VIP</span>}
              </Link>
            );
          })}
          {isVip && (
            <Link
              to="/settings"
              className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary transition-colors ml-1"
            >
              <Settings className="h-4 w-4" />
              Config
            </Link>
          )}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors ml-2"
          >
            <LogOut className="h-4 w-4" />
            Sair
          </button>
        </nav>
      </header>

      {/* Main content */}
      <main className="flex-1 pb-20 md:pb-6">
        <div className="mx-auto max-w-2xl px-4 py-6 md:max-w-5xl">{children}</div>
      </main>

      {/* Mobile bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 flex border-t bg-card pb-safe md:hidden">
        {mobileItems.map((item) => {
          const active = location.pathname === item.to;
          const locked = item.vipOnly && !isVip;
          return (
            <Link
              key={item.to}
              to={locked ? "#" : item.to}
              onClick={(e) => handleNavClick(e, item)}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium transition-colors ${
                locked
                  ? "text-muted-foreground/40"
                  : active
                  ? "text-primary"
                  : "text-muted-foreground"
              }`}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
              {locked && <span className="text-[8px] text-accent font-bold">VIP</span>}
            </Link>
          );
        })}
      </nav>

      <VipGateDialog open={vipDialogOpen} onOpenChange={setVipDialogOpen} />
    </div>
  );
}
