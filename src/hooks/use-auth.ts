import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const AUTH_USER_KEY = ["auth-user"] as const;

export type AuthUser = { id: string; email: string };

// Reads the signed-in user for display only; pages behind sign-in are gated by the _authenticated layout.
export function useAuth() {
  const query = useQuery({
    queryKey: AUTH_USER_KEY,
    queryFn: async (): Promise<AuthUser | null> => {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      return user ? { id: user.id, email: user.email ?? "" } : null;
    },
    staleTime: Infinity,
  });
  return { user: query.data ?? null, loading: query.isPending };
}
