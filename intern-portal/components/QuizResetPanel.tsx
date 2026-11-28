'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { resetInternQuiz } from '@/app/actions/hr'

export interface QuizAttemptRow {
  id: string
  user_id: string
  user_name: string
  module_id: string
  module_title: string
  score: number
  passed: boolean
  created_at: string
}

export function QuizResetPanel({ attempts }: { attempts: QuizAttemptRow[] }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function handleReset(userId: string, moduleId: string, userName: string, modTitle: string) {
    if (!confirm(`Reset quiz "${modTitle}" for ${userName}? They will be able to retake it.`)) {
      return
    }

    startTransition(async () => {
      const res = await resetInternQuiz(userId, moduleId)
      if (!res.success) {
        toast.error(res.error.message)
        return
      }
      toast.success(`Quiz reset for ${userName}.`)
      router.refresh()
    })
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-white">Taken Quizzes &amp; Reset</h2>
        <p className="text-xs text-zinc-500">
          Quizzes can only be taken once. Reset an intern&apos;s attempt below to allow a retake.
        </p>
      </div>

      <div
        className="rounded-[24px] overflow-hidden"
        style={{
          background: 'rgba(17, 24, 39, 0.7)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
        }}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-zinc-900/40 border-b border-zinc-800">
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">User</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Module</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Score</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Result</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {attempts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-sm text-zinc-500">
                    No quizzes have been submitted yet.
                  </td>
                </tr>
              ) : (
                attempts.map((a) => (
                  <tr key={a.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4 text-sm font-medium text-white">{a.user_name}</td>
                    <td className="px-6 py-4 text-sm text-zinc-300">{a.module_title}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-white">{a.score}%</td>
                    <td className="px-6 py-4">
                      {a.passed ? (
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          PASS
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-500/10 text-red-400 border border-red-500/20">
                          FAIL
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleReset(a.user_id, a.module_id, a.user_name, a.module_title)}
                        disabled={isPending}
                        className="px-4 py-1.5 rounded-xl text-xs font-bold bg-amber-500/10 text-amber-300 border border-amber-500/20 hover:bg-amber-500/20 transition-all cursor-pointer disabled:opacity-50"
                      >
                        Reset Quiz
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
