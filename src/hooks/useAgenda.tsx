import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface Tag {
  id: string;
  name: string;
  color: string;
}

interface AgendaContextType {
  tags: Tag[];
  loading: boolean;
  refreshTags: () => Promise<void>;
}

const AgendaContext = createContext<AgendaContextType | undefined>(undefined);

export function AgendaProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTags = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from("agenda_tags")
        .select("*")
        .order("name");

      if (error) throw error;
      
      if (data.length === 0) {
        // Trigger seed if no tags found
        await supabase.rpc("seed_default_agenda_tags", { target_user_id: user.id });
        const { data: seededData } = await supabase
          .from("agenda_tags")
          .select("*")
          .order("name");
        setTags(seededData || []);
      } else {
        setTags(data);
      }
    } catch (err) {
      console.error("Error fetching tags:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchTags();
    }
  }, [user]);

  return (
    <AgendaContext.Provider value={{ tags, loading, refreshTags: fetchTags }}>
      {children}
    </AgendaContext.Provider>
  );
}

export const useAgenda = () => {
  const context = useContext(AgendaContext);
  if (!context) throw new Error("useAgenda must be used within AgendaProvider");
  return context;
};
