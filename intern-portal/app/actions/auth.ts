'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { toAppError } from '@/lib/errors'
import type { ActionResult } from '@/lib/action-response'

// ─────────────────────────────────────────────────────────────
// login()
// Signs in with email + password, looks up the exact user's
// profile role, and redirects to /admin, /hr, or /dashboard.
// ─────────────────────────────────────────────────────────────
export async function login(formData: FormData): Promise<ActionResult<never>> {
  const email    = (formData.get('email')    as string | null)?.trim() ?? ''
  const password = (formData.get('password') as string | null)?.trim() ?? ''

  if (!email || !password) {
    return {
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Email and password are required.' },
    }
  }

  let targetPath = '/dashboard'

  try {
    const supabase = await createClient()

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })

    if (error || !data.user) {
      return {
        success: false,
        error: toAppError(error ?? new Error('Invalid login credentials')),
      }
    }

    // Look up role using admin client first (bypasses cookie timing),
    // and fall back to an authenticated client using the fresh access token if needed.
    let role: string | undefined

    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const adminClient = createAdminClient()
      const { data: adminProfile, error: adminErr } = await adminClient
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single()

      if (adminErr) {
        console.error('[login] Admin profile lookup error:', adminErr)
      } else {
        role = adminProfile?.role
      }
    }

    if (!role && data.session?.access_token) {
      const { createClient: createJwtClient } = await import('@supabase/supabase-js')
      const userClient = createJwtClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          global: {
            headers: {
              Authorization: `Bearer ${data.session.access_token}`,
            },
          },
        }
      )
      const { data: userProfile, error: userProfileErr } = await userClient
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .single()

      if (userProfileErr) {
        console.error('[login] User profile lookup error:', userProfileErr)
      } else {
        role = userProfile?.role
      }
    }

    const resolvedRole = role ?? 'intern'

    if (resolvedRole === 'admin') targetPath = '/admin'
    else if (resolvedRole === 'hr') targetPath = '/hr'
    else targetPath = '/dashboard'
  } catch (err) {
    return { success: false, error: toAppError(err) }
  }

  // Call redirect() outside try/catch so Next.js's internal redirect throw is never caught
  redirect(targetPath)
}

// ─────────────────────────────────────────────────────────────
// logout()
// Signs out and returns to /login.
// ─────────────────────────────────────────────────────────────
export async function logout(): Promise<void> {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
