import { supabase } from "@/integrations/supabase/client";
import { lovable, NativeSignInError } from "@/integrations/lovable";
import { SITE_URL } from "@/lib/tabs";

/** Creates the account; `signedIn` is false while the address still has to be confirmed by e-mail. */
export async function createAccount(email: string, password: string): Promise<{ signedIn: boolean }> {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: { emailRedirectTo: SITE_URL },
  });
  if (error) throw error;
  return { signedIn: data.session !== null };
}

/** Signs in with Google; "cancelled" means the visitor closed the Google window on their own. */
export async function signInWithGoogle(): Promise<"signed-in" | "cancelled" | "redirected"> {
  const result = await lovable.auth.signInWithOAuth("google");
  if (result.error instanceof NativeSignInError && result.error.code === "cancelled") return "cancelled";
  if (result.error) throw result.error;
  return result.redirected ? "redirected" : "signed-in";
}
