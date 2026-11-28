'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { authorizeIntern } from '@/app/actions/hr'

export interface InternProgressRow {
  id: string
  full_name: string
  is_authorized: boolean
  completedModules: number
  totalModules: number
  averageScore: number
  attempts: number
}

export function HrInternTable({ interns }: { interns: InternProgressRow[] }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function handleToggle(internId: string, nextValue: boolean) {
    startTransition(async () => {
      const res = await authorizeIntern(internId, nextValue)
      if (!res.success) {
        toast.error(res.error.message)
        return
      }
      toast.success(nextValue ? 'Intern authorized!' : 'Authorization revoked.')
      router.refresh()
    })
  }

  return (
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
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Intern</th>
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Progress</th>
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Avg Score</th>
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Authorization</th>
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/50">
            {interns.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-sm text-zinc-500">
                  No interns registered yet.
                </td>
              </tr>
            ) : (
              interns.map((intern) => {
                const pct =
                  intern.totalModules > 0
                    ? Math.round((intern.completedModules / intern.totalModules) * 100)
                    : 0
                return (
                  <tr key={intern.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-bold text-white">
                          {(intern.full_name || 'I').charAt(0).toUpperCase()}
                        </div>
                        <span className="text-sm font-medium text-white">
                          {intern.full_name || 'Unnamed Intern'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-24 h-2 bg-zinc-800 rounded-full overflow-hidden">
                          <div className="h-full bg-white" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs text-zinc-400">
                          {intern.completedModules}/{intern.totalModules} ({pct}%)
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-zinc-300">
                      {intern.attempts > 0 ? `${intern.averageScore}%` : '—'}
                    </td>
                    <td className="px-6 py-4">
                      {intern.is_authorized ? (
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          Authorized
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                          Pending
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleToggle(intern.id, !intern.is_authorized)}
                        disabled={isPending}
                        className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50 ${
                          intern.is_authorized
                            ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                            : 'bg-white text-black hover:bg-zinc-200'
                        }`}
                      >
                        {intern.is_authorized ? 'Revoke' : 'Authorize'}
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
