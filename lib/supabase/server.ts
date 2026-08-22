import { cache } from "react";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Called from a Server Component render; the proxy refreshes
            // the session cookie on the next request instead.
          }
        },
      },
    },
  );
}

/**
 * Cached per-request: layout.tsx and every page independently need to know
 * who's logged in, and auth.getUser() is a network round-trip to Supabase
 * Auth (not a free cookie read). Without this, that round-trip happened
 * twice (layout + page) on every navigation. React's cache() dedupes calls
 * with the same arguments during a single render pass.
 */
export const getUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});
