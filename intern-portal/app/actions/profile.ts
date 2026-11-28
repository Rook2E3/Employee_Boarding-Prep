'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { toAppError } from '@/lib/errors'
import type { ActionResult } from '@/lib/action-response'

/**
 * Allows any authenticated user (including interns) to update ONLY their own full_name.
 * Role and is_authorized cannot be modified here.
 */
export async function updateProfile(
  formData: FormData
): Promise<ActionResult<{ fullName: string }>> {
  try {
    const fullName = (formData.get('fullName') as string | null)?.trim() ?? ''

    if (!fullName || fullName.length < 2) {
      return {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Full name must be at least 2 characters.',
        },
      }
    }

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

    // Explicitly update only full_name for the authenticated user's own row
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ full_name: fullName })
      .eq('id', user.id)

    if (updateError) {
      return { success: false, error: toAppError(updateError) }
    }

    revalidatePath('/profile')
    revalidatePath('/dashboard')

    return { success: true, data: { fullName } }
  } catch (err) {
    return { success: false, error: toAppError(err) }
  }
}
