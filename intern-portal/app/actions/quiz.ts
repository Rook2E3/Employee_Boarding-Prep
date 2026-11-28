'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { toAppError } from '@/lib/errors'
import type { ActionResult } from '@/lib/action-response'

export interface QuestionFeedback {
  questionId: string
  selectedAnswer: string
  correctAnswer: string
  isCorrect: boolean
}

export interface QuizResult {
  score: number
  passed: boolean
  correctCount: number
  totalCount: number
  feedback: QuestionFeedback[]
}

const PASSING_THRESHOLD = 80

export async function submitQuiz(
  moduleId: string,
  answers: Record<string, string>
): Promise<ActionResult<QuizResult>> {
  try {
    const supabase = await createClient()

    // 1. Verify authenticated user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return {
        success: false,
        error: { code: 'AUTH_UNAUTHORIZED', message: 'You must be logged in to submit a quiz.' },
      }
    }

    // 2. Enforce 1-attempt rule (until reset by HR or Admin)
    const { data: existingSubmission } = await supabase
      .from('submissions')
      .select('id')
      .eq('user_id', user.id)
      .eq('module_id', moduleId)
      .limit(1)
      .maybeSingle()

    if (existingSubmission) {
      return {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'You have already taken this quiz. Ask HR or an Admin to reset it.',
        },
      }
    }

    // 3. Fetch quiz questions & correct answers from DB
    const { data: questions, error: quizError } = await supabase
      .from('quizzes')
      .select('id, correct_answer')
      .eq('module_id', moduleId)

    if (quizError) {
      return { success: false, error: toAppError(quizError) }
    }

    if (!questions || questions.length === 0) {
      return {
        success: false,
        error: {
          code: 'DB_NOT_FOUND',
          message: 'No quiz questions found for this module.',
        },
      }
    }

    // 4. Ensure all questions are answered
    const unanswered = questions.filter((q) => !answers[q.id])
    if (unanswered.length > 0) {
      return {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: `Please answer all ${questions.length} questions before submitting.`,
        },
      }
    }

    // 5. Grade answers server-side and build per-question feedback
    let correctCount = 0
    const feedback: QuestionFeedback[] = questions.map((q) => {
      const selectedAnswer = answers[q.id]
      const isCorrect = selectedAnswer === q.correct_answer
      if (isCorrect) correctCount++
      return {
        questionId: q.id,
        selectedAnswer,
        correctAnswer: q.correct_answer,
        isCorrect,
      }
    })

    const totalCount = questions.length
    const score = Math.round((correctCount / totalCount) * 100)
    const passed = score >= PASSING_THRESHOLD

    // 6. Record submission
    const { error: subError } = await supabase.from('submissions').insert({
      user_id: user.id,
      module_id: moduleId,
      score,
      passed,
    })

    if (subError) {
      return { success: false, error: toAppError(subError) }
    }

    // 7. Update progress for current module
    const { data: existingProgress } = await supabase
      .from('progress')
      .select('status')
      .eq('user_id', user.id)
      .eq('module_id', moduleId)
      .maybeSingle()

    const nextStatus = passed
      ? 'completed'
      : existingProgress?.status === 'completed'
        ? 'completed'
        : 'in_progress'

    const { error: progError } = await supabase.from('progress').upsert(
      {
        user_id: user.id,
        module_id: moduleId,
        status: nextStatus,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,module_id' }
    )

    if (progError) {
      return { success: false, error: toAppError(progError) }
    }

    // 8. If passed, unlock the next module in order
    if (passed) {
      const { data: currentModule } = await supabase
        .from('modules')
        .select('order_index')
        .eq('id', moduleId)
        .single()

      if (currentModule) {
        const { data: nextModule } = await supabase
          .from('modules')
          .select('id')
          .gt('order_index', currentModule.order_index)
          .order('order_index', { ascending: true })
          .limit(1)
          .maybeSingle()

        if (nextModule) {
          const { data: nextProg } = await supabase
            .from('progress')
            .select('status')
            .eq('user_id', user.id)
            .eq('module_id', nextModule.id)
            .maybeSingle()

          if (!nextProg || nextProg.status === 'locked') {
            await supabase.from('progress').upsert(
              {
                user_id: user.id,
                module_id: nextModule.id,
                status: 'in_progress',
                updated_at: new Date().toISOString(),
              },
              { onConflict: 'user_id,module_id' }
            )
          }
        }
      }
    }

    revalidatePath('/dashboard')
    revalidatePath(`/modules/${moduleId}`)

    return {
      success: true,
      data: { score, passed, correctCount, totalCount, feedback },
    }
  } catch (err) {
    return { success: false, error: toAppError(err) }
  }
}
