import type { QuizAttemptRow } from '@/components/QuizResetPanel'

export function mapQuizAttempts(
  submissions: Array<{
    id: string
    user_id: string
    module_id: string
    score: number | string
    passed: boolean
    created_at: string
  }>,
  profiles: Array<{ id: string; full_name: string }>,
  modules: Array<{ id: string; title: string }>
): QuizAttemptRow[] {
  const userMap = new Map(profiles.map((p) => [p.id, p.full_name || 'Unnamed User']))
  const moduleMap = new Map(modules.map((m) => [m.id, m.title]))

  return submissions.map((s) => ({
    id: s.id,
    user_id: s.user_id,
    user_name: userMap.get(s.user_id) ?? 'Unknown User',
    module_id: s.module_id,
    module_title: moduleMap.get(s.module_id) ?? 'Unknown Module',
    score: Number(s.score),
    passed: s.passed,
    created_at: s.created_at,
  }))
}
