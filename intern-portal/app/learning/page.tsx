import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Navbar } from '@/components/Navbar'

export const dynamic = 'force-dynamic'

export default async function LearningPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const [profileRes, modulesRes, progressRes, submissionsRes] = await Promise.all([
    supabase.from('profiles').select('full_name, role, is_authorized').eq('id', user.id).single(),
    supabase.from('modules').select('id, title, order_index').order('order_index', { ascending: true }),
    supabase.from('progress').select('module_id, status').eq('user_id', user.id),
    supabase.from('submissions').select('module_id, score, passed').eq('user_id', user.id),
  ])

  const profile = profileRes.data
  const modules = modulesRes.data ?? []
  const progressRows = progressRes.data ?? []
  const submissions = submissionsRes.data ?? []

  const progressMap = new Map<string, 'locked' | 'in_progress' | 'completed'>()
  for (const row of progressRows) {
    progressMap.set(row.module_id, row.status)
  }

  const bestScoreMap = new Map<string, { score: number; passed: boolean }>()
  for (const sub of submissions) {
    const prev = bestScoreMap.get(sub.module_id)
    if (!prev || Number(sub.score) > prev.score) {
      bestScoreMap.set(sub.module_id, { score: Number(sub.score), passed: sub.passed })
    }
  }

  const enrichedModules = modules.map((mod, idx) => {
    const explicit = progressMap.get(mod.id)
    let status: 'locked' | 'in_progress' | 'completed' = explicit ?? 'locked'
    if (!explicit) {
      if (idx === 0) {
        status = 'in_progress'
      } else {
        const prevStatus = progressMap.get(modules[idx - 1].id)
        if (prevStatus === 'completed') status = 'in_progress'
      }
    }
    return { ...mod, status, bestSubmission: bestScoreMap.get(mod.id) ?? null }
  })

  const totalModules = enrichedModules.length
  const completedCount = enrichedModules.filter((m) => m.status === 'completed').length

  return (
    <div className="min-h-screen bg-[#030712] text-zinc-100 flex flex-col relative overflow-x-hidden">
      {/* Background */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-zinc-800/20 rounded-full blur-[100px]" />
        <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-zinc-900/40 rounded-full blur-[150px]" />
      </div>

      <Navbar
        fullName={profile?.full_name ?? 'Intern'}
        role={profile?.role ?? 'intern'}
        activePath="learning"
      />

      <main className="flex-1 relative z-10 py-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">

          {/* Header */}
          <div className="flex items-end justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white tracking-tight">My Learning</h1>
              <p className="text-zinc-400 mt-1">
                {completedCount} of {totalModules} modules completed
              </p>
            </div>
            <div className="text-right">
              <p className="text-4xl font-bold text-white">
                {totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0}%
              </p>
              <p className="text-xs text-zinc-500 uppercase tracking-widest mt-1">Complete</p>
            </div>
          </div>

          {/* Progress bar */}
          <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-all duration-700"
              style={{ width: `${totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0}%` }}
            />
          </div>

          {/* Module List */}
          <div className="space-y-4">
            {enrichedModules.length === 0 ? (
              <div
                className="rounded-2xl p-10 text-center text-zinc-500"
                style={{ background: 'rgba(17,24,39,0.6)', border: '1px solid rgba(255,255,255,0.08)' }}
              >
                No modules published yet. Check back soon.
              </div>
            ) : (
              enrichedModules.map((mod, index) => {
                const isCompleted = mod.status === 'completed'
                const isInProgress = mod.status === 'in_progress'
                const isLocked = mod.status === 'locked'

                const leftBorder = isCompleted
                  ? 'border-l-emerald-500'
                  : isInProgress
                  ? 'border-l-white'
                  : 'border-l-zinc-800'

                const iconBg = isCompleted
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                  : isInProgress
                  ? 'bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.1)]'
                  : 'bg-zinc-900/50 border-zinc-800 text-zinc-700'

                const badge = isCompleted
                  ? { label: 'COMPLETED', cls: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' }
                  : isInProgress
                  ? { label: 'IN PROGRESS', cls: 'bg-white/10 text-white border-white/20' }
                  : { label: 'LOCKED', cls: 'bg-zinc-900 text-zinc-600 border-zinc-800' }

                const sub = mod.bestSubmission

                const inner = (
                  <>
                    <div className="flex items-center gap-5">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center border flex-shrink-0 ${iconBg}`}>
                        {isCompleted && (
                          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                          </svg>
                        )}
                        {isInProgress && (
                          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M8 5v14l11-7z" />
                          </svg>
                        )}
                        {isLocked && (
                          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
                          </svg>
                        )}
                      </div>
                      <div>
                        <p className="text-xs text-zinc-500 font-medium uppercase tracking-widest mb-0.5">
                          Module {index + 1}
                        </p>
                        <h3 className={`font-semibold ${isLocked ? 'text-zinc-500' : 'text-white'}`}>
                          {mod.title}
                        </h3>
                        <p className="text-sm mt-0.5 text-zinc-500">
                          {isCompleted && sub ? `Score: ${sub.score}% ${sub.passed ? '· Passed ✓' : '· Not passed'}` : ''}
                          {isInProgress && sub ? `Last attempt: ${sub.score}% (80% to pass)` : ''}
                          {isInProgress && !sub ? 'Ready to start · Score ≥ 80% to pass' : ''}
                          {isLocked ? `Complete Module ${index} to unlock` : ''}
                        </p>
                      </div>
                    </div>
                    <span className={`px-3 py-1 text-xs font-bold rounded-lg border whitespace-nowrap ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </>
                )

                if (isLocked) {
                  return (
                    <div
                      key={mod.id}
                      className={`rounded-2xl p-5 border-l-4 ${leftBorder} flex items-center justify-between opacity-50`}
                      style={{
                        background: 'rgba(17,24,39,0.4)',
                        borderTop: '1px solid rgba(255,255,255,0.05)',
                        borderRight: '1px solid rgba(255,255,255,0.05)',
                        borderBottom: '1px solid rgba(255,255,255,0.05)',
                      }}
                    >
                      {inner}
                    </div>
                  )
                }

                return (
                  <Link
                    key={mod.id}
                    href={`/modules/${mod.id}`}
                    className={`block rounded-2xl p-5 border-l-4 ${leftBorder} flex items-center justify-between hover:bg-zinc-800/30 transition-all`}
                    style={{
                      background: 'rgba(17,24,39,0.6)',
                      backdropFilter: 'blur(12px)',
                      borderTop: '1px solid rgba(255,255,255,0.08)',
                      borderRight: '1px solid rgba(255,255,255,0.08)',
                      borderBottom: '1px solid rgba(255,255,255,0.08)',
                    }}
                  >
                    {inner}
                  </Link>
                )
              })
            )}
          </div>

        </div>
      </main>
    </div>
  )
}
