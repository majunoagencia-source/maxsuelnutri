import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Layout } from "@/components/Layout";
import { AdminLayout } from "@/components/AdminLayout";
import ErrorBoundary from "@/components/ErrorBoundary";
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";
import Agenda from "./pages/Agenda";
import Diary from "./pages/Diary";
import Nutrition from "./pages/Nutrition";
import EnergyBalance from "./pages/EnergyBalance";
import Fasting from "./pages/Fasting";
import Hydration from "./pages/Hydration";
import SleepPage from "./pages/Sleep";
import Evolution from "./pages/Evolution";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import Admin from "./pages/Admin";
import Recipes from "./pages/Recipes";
import RecipeDetail from "./pages/RecipeDetail";
import AdminRecipes from "./pages/AdminRecipes";
import Community from "./pages/Community";
import Workout from "./pages/Workout";
import Courses from "./pages/Courses";
import MyFoodsPage from "./pages/MyFoodsPage";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminModeration from "./pages/admin/AdminModeration";
import AdminCourses from "./pages/admin/AdminCourses";
import AdminChallenges from "./pages/admin/AdminChallenges";
import AdminFoods from "./pages/admin/AdminFoods";
import AdminAI from "./pages/admin/AdminAI";
import AdminReports from "./pages/admin/AdminReports";
import AdminAnnouncements from "./pages/admin/AdminAnnouncements";
import AdminLogs from "./pages/admin/AdminLogs";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminFoodRequests from "./pages/admin/AdminFoodRequests";
import AdminUserFoods from "./pages/admin/AdminUserFoods";
import NotFound from "./pages/NotFound";
import Install from "./pages/Install";
import PWAUpdatePrompt from "./components/PWAUpdatePrompt";
import { AgendaProvider } from "./hooks/useAgenda";

const queryClient = new QueryClient();

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AgendaProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <PWAUpdatePrompt />
            <BrowserRouter>
              <Routes>
                <Route path="/auth" element={<Auth />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/install" element={<Install />} />

                {/* Visitor-accessible routes */}
                <Route path="/courses" element={<ProtectedRoute><Layout><Courses /></Layout></ProtectedRoute>} />
                <Route path="/recipes" element={<ProtectedRoute><Layout><Recipes /></Layout></ProtectedRoute>} />
                <Route path="/recipes/:id" element={<ProtectedRoute><Layout><RecipeDetail /></Layout></ProtectedRoute>} />

                {/* All authenticated routes */}
                <Route path="/" element={<ProtectedRoute><Layout><Dashboard /></Layout></ProtectedRoute>} />
                <Route path="/agenda" element={<ProtectedRoute><Layout><Agenda /></Layout></ProtectedRoute>} />
                <Route path="/diary" element={<ProtectedRoute><Layout><Diary /></Layout></ProtectedRoute>} />
                <Route path="/nutrition" element={<ProtectedRoute><Layout><Nutrition /></Layout></ProtectedRoute>} />
                <Route path="/energy-balance" element={<ProtectedRoute><Layout><EnergyBalance /></Layout></ProtectedRoute>} />
                <Route path="/fasting" element={<ProtectedRoute><Layout><Fasting /></Layout></ProtectedRoute>} />
                <Route path="/hydration" element={<ProtectedRoute><Layout><Hydration /></Layout></ProtectedRoute>} />
                <Route path="/sleep" element={<ProtectedRoute><Layout><SleepPage /></Layout></ProtectedRoute>} />
                <Route path="/evolution" element={<ProtectedRoute><Layout><Evolution /></Layout></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute><Layout><Profile /></Layout></ProtectedRoute>} />
                <Route path="/settings" element={<ProtectedRoute><Layout><Settings /></Layout></ProtectedRoute>} />
                <Route path="/community" element={<ProtectedRoute><Layout><Community /></Layout></ProtectedRoute>} />
                <Route path="/workout" element={<ProtectedRoute><Layout><Workout /></Layout></ProtectedRoute>} />
                <Route path="/my-foods" element={<ProtectedRoute><Layout><MyFoodsPage /></Layout></ProtectedRoute>} />
                
                {/* Admin routes - separate layout */}
                <Route path="/admin" element={<ProtectedRoute adminOnly><AdminLayout><Admin /></AdminLayout></ProtectedRoute>} />
                <Route path="/admin/users" element={<ProtectedRoute adminOnly><AdminLayout><AdminUsers /></AdminLayout></ProtectedRoute>} />
                <Route path="/admin/moderation" element={<ProtectedRoute adminOnly><AdminLayout><AdminModeration /></AdminLayout></ProtectedRoute>} />
                <Route path="/admin/recipes" element={<ProtectedRoute adminOnly><AdminLayout><AdminRecipes /></AdminLayout></ProtectedRoute>} />
                <Route path="/admin/courses" element={<ProtectedRoute adminOnly><AdminLayout><AdminCourses /></AdminLayout></ProtectedRoute>} />
                <Route path="/admin/challenges" element={<ProtectedRoute adminOnly><AdminLayout><AdminChallenges /></AdminLayout></ProtectedRoute>} />
                <Route path="/admin/foods" element={<ProtectedRoute adminOnly><AdminLayout><AdminFoods /></AdminLayout></ProtectedRoute>} />
                <Route path="/admin/ai-assistant" element={<ProtectedRoute adminOnly><AdminLayout><AdminAI /></AdminLayout></ProtectedRoute>} />
                <Route path="/admin/reports" element={<ProtectedRoute adminOnly><AdminLayout><AdminReports /></AdminLayout></ProtectedRoute>} />
                <Route path="/admin/announcements" element={<ProtectedRoute adminOnly><AdminLayout><AdminAnnouncements /></AdminLayout></ProtectedRoute>} />
                <Route path="/admin/logs" element={<ProtectedRoute adminOnly><AdminLayout><AdminLogs /></AdminLayout></ProtectedRoute>} />
                <Route path="/admin/settings" element={<ProtectedRoute adminOnly><AdminLayout><AdminSettings /></AdminLayout></ProtectedRoute>} />
                <Route path="/admin/food-requests" element={<ProtectedRoute adminOnly><AdminLayout><AdminFoodRequests /></AdminLayout></ProtectedRoute>} />
                <Route path="/admin/user-foods" element={<ProtectedRoute adminOnly><AdminLayout><AdminUserFoods /></AdminLayout></ProtectedRoute>} />

                <Route path="/communy" element={<Navigate to="/community" replace />} />
                <Route path="/comunidade" element={<Navigate to="/community" replace />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </TooltipProvider>
        </AgendaProvider>
      </AuthProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
