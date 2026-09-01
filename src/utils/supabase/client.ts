import { createBrowserClient } from '@supabase/ssr';

/**
 * Creates a Supabase client for use in Client Components ('use client').
 * Uses the public anon key — safe to expose in the browser.
 * RLS policies on the database enforce all access control.
 *
 * Call this at the top of your Client Component (not inside hooks/effects)
 * or store the instance in a module-level singleton to avoid re-creating it.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
