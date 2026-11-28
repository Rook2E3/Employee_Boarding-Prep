'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { toAppError } from '@/lib/errors'
import type { ActionResult } from '@/lib/action-response'

export async function authorizeIntern(
  internId: string,
  authorize: boolean = true
): Promise<ActionResult<{ internId: string; is_authorized: boolean }>> {
  try {
    const supabase = await createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return {
        success: false,
        error: { code: 'AUTH_UNAUTHORIZED', message: 'You must be logged in.' },
      }
    }

    const { data: caller } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (!caller || !['hr', 'admin'].includes(caller.role)) {
      return {
        success: false,
        error: {
          code: 'AUTH_FORBIDDEN',
          message: 'Only HR or Admin can authorize interns.',
        },
      }
    }

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ is_authorized: authorize })
      .eq('id', internId)
      .eq('role', 'intern')

    if (updateError) {
      return { success: false, error: toAppError(updateError) }
    }

    revalidatePath('/hr')
    revalidatePath('/admin')
    revalidatePath('/dashboard')

    return {
      success: true,
      data: { internId, is_authorized: authorize },
    }
  } catch (err) {
    return { success: false, error: toAppError(err) }
  }
}

export async function resetInternQuiz(
  internId: string,
  moduleId: string
): Promise<ActionResult<{ internId: string; moduleId: string }>> {
  try {
    const supabase = await createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return {
        success: false,
        error: { code: 'AUTH_UNAUTHORIZED', message: 'You must be logged in.' },
      }
    }

    const { data: caller } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (!caller || !['hr', 'admin'].includes(caller.role)) {
      return {
        success: false,
        error: {
          code: 'AUTH_FORBIDDEN',
          message: 'Only HR or Admin can reset quizzes.',
        },
      }
    }

    const adminSupabase = createAdminClient()

    const { error: delError } = await adminSupabase
      .from('submissions')
      .delete()
      .eq('user_id', internId)
      .eq('module_id', moduleId)

    if (delError) {
      return { success: false, error: toAppError(delError) }
    }

    const { error: progError } = await adminSupabase.from('progress').upsert(
      {
        user_id: internId,
        module_id: moduleId,
        status: 'in_progress',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,module_id' }
    )

    if (progError) {
      return { success: false, error: toAppError(progError) }
    }

    revalidatePath('/hr')
    revalidatePath('/admin')
    revalidatePath('/dashboard')
    revalidatePath(`/modules/${moduleId}`)

    return { success: true, data: { internId, moduleId } }
  } catch (err) {
    return { success: false, error: toAppError(err) }
  }
}
