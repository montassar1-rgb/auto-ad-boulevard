import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { accountLayoutHead } from "@/lib/account-pages";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  staticData: { sitemap: "exclude-subtree" },
  // The session lives in the browser, so the gate cannot run on the server.
  ssr: false,
  // The server renders no further than this layout, so it carries the title of the page inside.
  head: ({ matches }) => accountLayoutHead(matches.at(-1)?.routeId),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    return { user: { id: data.user.id, email: data.user.email ?? "" } };
  },
  component: () => <Outlet />,
});
