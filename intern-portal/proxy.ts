import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function proxy(request: NextRequest) {
  try {
    let supabaseResponse = NextResponse.next({ request })

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
            supabaseResponse = NextResponse.next({ request })
            cookiesToSet.forEach(({ name, value, options }) =>
              supabaseResponse.cookies.set(name, value, options)
            )
          },
        },
      }
    )

    // Refresh session (keeps cookie alive)
    const { data: { user }, error: userError } = await supabase.auth.getUser()

    if (userError) {
      console.error('[Middleware] Session error:', userError.message)
    }

    const { pathname } = request.nextUrl

    // ── Redirect unauthenticated users to /login ──────────────
    const protectedRoutes = ['/dashboard', '/modules', '/hr', '/admin']
    const isProtected = protectedRoutes.some(route => pathname.startsWith(route))

    if (!user && isProtected) {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      return NextResponse.redirect(url)
    }

    // ── RBAC: role-based route protection ────────────────────
    if (user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()

      const role = profile?.role

      // Interns cannot access /admin or /hr
      if (role === 'intern' && (pathname.startsWith('/admin') || pathname.startsWith('/hr'))) {
        const url = request.nextUrl.clone()
        url.pathname = '/dashboard'
        return NextResponse.redirect(url)
      }

      // HR cannot access /admin
      if (role === 'hr' && pathname.startsWith('/admin')) {
        const url = request.nextUrl.clone()
        url.pathname = '/hr'
        return NextResponse.redirect(url)
      }

      // Redirect logged-in users away from /login
      if (pathname === '/login') {
        const url = request.nextUrl.clone()
        url.pathname = role === 'admin' ? '/admin' : role === 'hr' ? '/hr' : '/dashboard'
        return NextResponse.redirect(url)
      }
    }

    return supabaseResponse
  } catch (err) {
    // Middleware crashed — log and redirect to login with error param
    console.error('[Middleware] Unexpected error:', err)
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('error', 'session_error')
    return NextResponse.redirect(url)
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths EXCEPT:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico
     * - Public assets
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
