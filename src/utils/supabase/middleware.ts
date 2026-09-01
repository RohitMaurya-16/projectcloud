import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Refreshes the user's Supabase session on every request so that
 * Server Components can read the up-to-date session from cookies.
 *
 * Also enforces route protection:
 *   - /profile/*  → requires login
 *   - /admin/*    → requires login
 *   - /auth/*     → redirects to /profile if already logged in
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh session — IMPORTANT: do not add code between createServerClient
  // and this getUser() call, as it may cause auth issues.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // Redirect unauthenticated users away from protected routes.
  const isProtected =
    pathname.startsWith('/profile') || pathname.startsWith('/admin');

  if (isProtected && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/auth/login';
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Redirect already-logged-in users away from auth pages.
  const isAuthPage = pathname.startsWith('/auth');
  if (isAuthPage && user) {
    const profileUrl = request.nextUrl.clone();
    profileUrl.pathname = '/profile';
    return NextResponse.redirect(profileUrl);
  }

  return supabaseResponse;
}