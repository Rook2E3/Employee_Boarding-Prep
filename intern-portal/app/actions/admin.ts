'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { toAppError } from '@/lib/errors'
import type { ActionResult } from '@/lib/action-response'

import type { AppError } from '@/lib/errors'

type UserRole = 'intern' | 'hr' | 'admin'

type RequireRoleResult =
  | { ok: true; supabase: Awaited<ReturnType<typeof createClient>>; userId: string; role: UserRole }
  | { ok: false; error: AppError }

async function requireRole(allowedRoles: UserRole[]): Promise<RequireRoleResult> {
  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return {
      ok: false,
      error: { code: 'AUTH_UNAUTHORIZED', message: 'You must be logged in.' },
    }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (!profile || !allowedRoles.includes(profile.role as UserRole)) {
    return {
      ok: false,
      error: {
        code: 'AUTH_FORBIDDEN',
        message: 'You do not have permission to perform this action.',
      },
    }
  }

  return { ok: true, supabase, userId: user.id, role: profile.role as UserRole }
}

export interface ModuleInput {
  title: string
  content: string
  order_index: number
}

export async function createModule(
  input: ModuleInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const auth = await requireRole(['hr', 'admin'])
    if (!auth.ok) return { success: false, error: auth.error }

    const title = input.title.trim()
    if (!title) {
      return {
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Module title is required.' },
      }
    }

    const { data, error } = await auth.supabase
      .from('modules')
      .insert({
        title,
        content: input.content.trim(),
        order_index: Number(input.order_index) || 0,
      })
      .select('id')
      .single()

    if (error) return { success: false, error: toAppError(error) }

    revalidatePath('/admin')
    revalidatePath('/hr')
    revalidatePath('/dashboard')

    return { success: true, data: { id: data.id } }
  } catch (err) {
    return { success: false, error: toAppError(err) }
  }
}

export async function editModule(
  id: string,
  input: ModuleInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const auth = await requireRole(['hr', 'admin'])
    if (!auth.ok) return { success: false, error: auth.error }

    const title = input.title.trim()
    if (!title) {
      return {
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Module title is required.' },
      }
    }

    const { error } = await auth.supabase
      .from('modules')
      .update({
        title,
        content: input.content.trim(),
        order_index: Number(input.order_index) || 0,
      })
      .eq('id', id)

    if (error) return { success: false, error: toAppError(error) }

    revalidatePath('/admin')
    revalidatePath('/hr')
    revalidatePath('/dashboard')
    revalidatePath(`/modules/${id}`)

    return { success: true, data: { id } }
  } catch (err) {
    return { success: false, error: toAppError(err) }
  }
}

export async function deleteModule(id: string): Promise<ActionResult<{ id: string }>> {
  try {
    const auth = await requireRole(['admin'])
    if (!auth.ok) return { success: false, error: auth.error }

    const { error } = await auth.supabase.from('modules').delete().eq('id', id)

    if (error) return { success: false, error: toAppError(error) }

    revalidatePath('/admin')
    revalidatePath('/hr')
    revalidatePath('/dashboard')

    return { success: true, data: { id } }
  } catch (err) {
    return { success: false, error: toAppError(err) }
  }
}

export async function addQuizQuestion(input: {
  module_id: string
  question: string
  options: string[]
  correct_answer: string
}): Promise<ActionResult<{ id: string }>> {
  try {
    const auth = await requireRole(['hr', 'admin'])
    if (!auth.ok) return { success: false, error: auth.error }

    const question = input.question.trim()
    const cleanOptions = input.options.map((o) => o.trim()).filter(Boolean)

    if (!question || cleanOptions.length < 2) {
      return {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Provide a question and at least 2 options.',
        },
      }
    }

    if (!cleanOptions.includes(input.correct_answer)) {
      return {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Correct answer must match one of the options.',
        },
      }
    }

    const { data, error } = await auth.supabase
      .from('quizzes')
      .insert({
        module_id: input.module_id,
        question,
        options: cleanOptions,
        correct_answer: input.correct_answer,
      })
      .select('id')
      .single()

    if (error) return { success: false, error: toAppError(error) }

    revalidatePath('/admin')
    revalidatePath('/hr')
    revalidatePath(`/modules/${input.module_id}`)

    return { success: true, data: { id: data.id } }
  } catch (err) {
    return { success: false, error: toAppError(err) }
  }
}

export async function deleteQuizQuestion(
  id: string,
  moduleId: string
): Promise<ActionResult<{ id: string }>> {
  try {
    const auth = await requireRole(['hr', 'admin'])
    if (!auth.ok) return { success: false, error: auth.error }

    const { error } = await auth.supabase.from('quizzes').delete().eq('id', id)

    if (error) return { success: false, error: toAppError(error) }

    revalidatePath('/admin')
    revalidatePath('/hr')
    revalidatePath(`/modules/${moduleId}`)

    return { success: true, data: { id } }
  } catch (err) {
    return { success: false, error: toAppError(err) }
  }
}

export async function updateUserRole(
  userId: string,
  role: UserRole
): Promise<ActionResult<{ userId: string; role: UserRole }>> {
  try {
    const auth = await requireRole(['admin'])
    if (!auth.ok) return { success: false, error: auth.error }

    if (auth.userId === userId && role !== 'admin') {
      return {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'You cannot demote your own admin account.',
        },
      }
    }

    const { error } = await auth.supabase
      .from('profiles')
      .update({ role })
      .eq('id', userId)

    if (error) return { success: false, error: toAppError(error) }

    revalidatePath('/admin')
    revalidatePath('/hr')

    return { success: true, data: { userId, role } }
  } catch (err) {
    return { success: false, error: toAppError(err) }
  }
}

export async function createUserWithRole(input: {
  email: string
  password: string
  fullName: string
  role: UserRole
}): Promise<ActionResult<{ userId: string }>> {
  try {
    const auth = await requireRole(['admin'])
    if (!auth.ok) return { success: false, error: auth.error }

    const email = input.email.trim().toLowerCase()
    const fullName = input.fullName.trim()
    const password = input.password

    if (!email || !fullName || password.length < 6) {
      return {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Full name, valid email, and password (min 6 characters) are required.',
        },
      }
    }

    const adminSupabase = createAdminClient()

    const { data: created, error: createError } = await adminSupabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    })

    if (createError || !created.user) {
      return {
        success: false,
        error: toAppError(createError ?? new Error('Failed to create user')),
      }
    }

    const { error: profileError } = await adminSupabase
      .from('profiles')
      .upsert({
        id: created.user.id,
        full_name: fullName,
        role: input.role,
        is_authorized: input.role !== 'intern',
      })

    if (profileError) {
      return { success: false, error: toAppError(profileError) }
    }

    revalidatePath('/admin')
    revalidatePath('/hr')

    return { success: true, data: { userId: created.user.id } }
  } catch (err) {
    return { success: false, error: toAppError(err) }
  }
}

export async function deleteUserProfile(
  userId: string
): Promise<ActionResult<{ userId: string }>> {
  try {
    const auth = await requireRole(['admin'])
    if (!auth.ok) return { success: false, error: auth.error }

    if (auth.userId === userId) {
      return {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'You cannot delete your own admin account.',
        },
      }
    }

    const adminSupabase = createAdminClient()

    // Delete from auth.users (cascades to profiles, progress, submissions)
    const { error: authDeleteErr } = await adminSupabase.auth.admin.deleteUser(userId)

    if (authDeleteErr) {
      // Fallback: if no auth user exists, delete orphan profile directly
      const { error: profileDeleteErr } = await adminSupabase
        .from('profiles')
        .delete()
        .eq('id', userId)

      if (profileDeleteErr) {
        return { success: false, error: toAppError(authDeleteErr) }
      }
    }

    revalidatePath('/admin')
    revalidatePath('/hr')

    return { success: true, data: { userId } }
  } catch (err) {
    return { success: false, error: toAppError(err) }
  }
}
