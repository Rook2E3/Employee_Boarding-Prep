import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Navbar } from '@/components/Navbar'

export default async function DashboardPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Fetch profile, modules, progress, and submissions in parallel
  const [profileRes, modulesRes, progressRes, submissionsRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase.from('modules').select('*').order('order_index', { ascending: true }),
    supabase.from('progress').select('*').eq('user_id', user.id),
    supabase
      .from('submissions')
      .select('*, modules(title)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false }),
  ])

  const profile = profileRes.data
  const modules = modulesRes.data ?? []
  const progressRows = progressRes.data ?? []
  const submissions = submissionsRes.data ?? []

  // Map progress and best score per module
  const progressMap = new Map<string, 'locked' | 'in_progress' | 'completed'>()
  for (const row of progressRows) {
    progressMap.set(row.module_id, row.status)
  }

  const bestScoreMap = new Map<string, { score: number; passed: boolean; created_at: string }>()
  for (const sub of submissions) {
    const prev = bestScoreMap.get(sub.module_id)
    if (!prev || Number(sub.score) > prev.score) {
      bestScoreMap.set(sub.module_id, {
        score: Number(sub.score),
        passed: sub.passed,
        created_at: sub.created_at,
      })
    }
  }

  // Compute effective status for each module:
  // First module defaults to 'in_progress' if no progress row exists;
  // any module immediately following a 'completed' module is 'in_progress'.
  const enrichedModules = modules.map((mod, idx) => {
    const explicit = progressMap.get(mod.id)
    let status: 'locked' | 'in_progress' | 'completed' = explicit ?? 'locked'
    if (!explicit) {
      if (idx === 0) {
        status = 'in_progress'
      } else {
        const prevMod = modules[idx - 1]
        const prevStatus = progressMap.get(prevMod.id)
        if (prevStatus === 'completed') {
          status = 'in_progress'
        }
      }
    }
    return {
      ...mod,
      status,
      bestSubmission: bestScoreMap.get(mod.id) ?? null,
    }
  })

  const totalModules = enrichedModules.length
  const completedCount = enrichedModules.filter((m) => m.status === 'completed').length
  const progressPercent = totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0

  const averageScore =
    submissions.length > 0
      ? Math.round(submissions.reduce((acc, s) => acc + Number(s.score), 0) / submissions.length)
      : 0

  const resumeModule =
    enrichedModules.find((m) => m.status === 'in_progress') ??
    enrichedModules.find((m) => m.status !== 'completed') ??
    enrichedModules[0]

  const firstName = (profile?.full_name || 'Intern').split(' ')[0]

  return (
    <div className="min-h-screen bg-[#030712] text-zinc-100 flex flex-col relative overflow-x-hidden">
      {/* Background Decorative Elements */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-zinc-800/20 rounded-full blur-[100px]" />
        <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-zinc-900/40 rounded-full blur-[150px]" />
      </div>

      <Navbar
        fullName={profile?.full_name ?? 'Intern'}
        role={profile?.role ?? 'intern'}
        activePath="dashboard"
      />

      <main className="flex-1 relative z-10 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          {/* Authorization Banner (if not yet authorized by HR) */}
          {profile && !profile.is_authorized && (
            <div className="rounded-2xl p-4 bg-amber-500/10 border border-amber-500/20 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <svg className="w-5 h-5 text-amber-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
                </svg>
                <p className="text-sm text-amber-200/90">
                  Your account is pending HR authorization. Complete your readiness modules while waiting for approval.
                </p>
              </div>
              <span className="px-3 py-1 text-xs font-semibold rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 whitespace-nowrap">
                Pending HR
              </span>
            </div>
          )}

          {/* Welcome Section */}
          <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2">
              <h1 className="text-4xl font-bold tracking-tight text-white">
                Welcome back, {firstName}!
              </h1>
              <p className="text-zinc-400 max-w-lg">
                You&apos;ve completed {progressPercent}% of your readiness path. Keep pushing forward to reach your goal.
              </p>
            </div>
            <div className="flex gap-4">
              {resumeModule && (
                <Link
                  href={`/modules/${resumeModule.id}`}
                  className="bg-white text-black font-semibold px-6 py-3 rounded-xl hover:bg-zinc-200 transition-all flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  Resume Learning
                </Link>
              )}
              <a
                href="#modules"
                className="bg-zinc-800/50 border border-zinc-700/50 text-white font-semibold px-6 py-3 rounded-xl hover:bg-zinc-800 transition-all flex items-center gap-2"
              >
                View All Modules
              </a>
            </div>
          </header>

          {/* Progress & Stats */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Large Progress Card */}
            <div
              className="lg:col-span-2 rounded-[32px] p-8"
              style={{
                background: 'rgba(17, 24, 39, 0.6)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-semibold text-zinc-300">Overall Readiness Progress</h2>
                <span className="text-2xl font-bold text-white">{progressPercent}%</span>
              </div>
              <div className="w-full h-4 bg-zinc-900 rounded-full overflow-hidden mb-4 border border-zinc-800">
                <div
                  className="h-full bg-white rounded-full transition-all duration-700"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-zinc-500 font-medium">
                <span>Onboarding Start</span>
                <span>Final Assessment</span>
              </div>
            </div>

            {/* Modules Completed */}
            <div
              className="rounded-[32px] p-8 flex flex-col justify-between"
              style={{
                background: 'rgba(17, 24, 39, 0.6)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <div className="w-10 h-10 bg-zinc-800/50 rounded-lg flex items-center justify-center border border-zinc-700/50 mb-4">
                <svg className="w-5 h-5 text-zinc-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                </svg>
              </div>
              <div>
                <p className="text-zinc-500 text-sm font-medium">Modules Completed</p>
                <p className="text-3xl font-bold text-white">
                  {completedCount}/{totalModules}
                </p>
              </div>
            </div>

            {/* Average Score */}
            <div
              className="rounded-[32px] p-8 flex flex-col justify-between"
              style={{
                background: 'rgba(17, 24, 39, 0.6)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <div className="w-10 h-10 bg-zinc-800/50 rounded-lg flex items-center justify-center border border-zinc-700/50 mb-4">
                <svg className="w-5 h-5 text-zinc-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" />
                </svg>
              </div>
              <div>
                <p className="text-zinc-500 text-sm font-medium">Average Score</p>
                <p className="text-3xl font-bold text-white">{averageScore}%</p>
              </div>
            </div>
          </div>

          {/* Bottom Grid: Modules & Activity */}
          <div id="modules" className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Modules List */}
            <div className="lg:col-span-2 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-white">Learning Modules</h2>
                <span className="text-zinc-500 text-sm">{totalModules} modules</span>
              </div>

              {enrichedModules.length === 0 ? (
                <div
                  className="rounded-2xl p-8 text-center text-zinc-400"
                  style={{
                    background: 'rgba(17, 24, 39, 0.6)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                  }}
                >
                  No learning modules have been published yet. Check back soon.
                </div>
              ) : (
                <div className="space-y-4">
                  {enrichedModules.map((mod, index) => {
                    if (mod.status === 'completed') {
                      return (
                        <Link
                          key={mod.id}
                          href={`/modules/${mod.id}`}
                          className="block rounded-2xl p-5 border-l-4 border-l-emerald-500 flex items-center justify-between hover:bg-zinc-800/40 transition-all"
                          style={{
                            background: 'rgba(17, 24, 39, 0.6)',
                            backdropFilter: 'blur(12px)',
                            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                            borderRight: '1px solid rgba(255, 255, 255, 0.08)',
                            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                          }}
                        >
                          <div className="flex items-center gap-5">
                            <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-400">
                              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                              </svg>
                            </div>
                            <div>
                              <h3 className="font-semibold text-white">
                                Module {index + 1}: {mod.title}
                              </h3>
                              <p className="text-sm text-zinc-500">
                                {mod.bestSubmission
                                  ? `Best Score: ${mod.bestSubmission.score}%`
                                  : 'Completed'}
                              </p>
                            </div>
                          </div>
                          <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 text-xs font-bold rounded-lg border border-emerald-500/20">
                            COMPLETED
                          </span>
                        </Link>
                      )
                    }

                    if (mod.status === 'in_progress') {
                      return (
                        <Link
                          key={mod.id}
                          href={`/modules/${mod.id}`}
                          className="block group rounded-2xl p-5 border-l-4 border-l-white flex items-center justify-between bg-zinc-900/40 hover:border-white/20 transition-all"
                          style={{
                            backdropFilter: 'blur(12px)',
                            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                            borderRight: '1px solid rgba(255, 255, 255, 0.08)',
                            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                          }}
                        >
                          <div className="flex items-center gap-5">
                            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-black shadow-[0_0_20px_rgba(255,255,255,0.1)]">
                              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M8 5v14l11-7z" />
                              </svg>
                            </div>
                            <div>
                              <h3 className="font-semibold text-white">
                                Module {index + 1}: {mod.title}
                              </h3>
                              <p className="text-sm text-zinc-400">
                                {mod.bestSubmission
                                  ? `Last attempt: ${mod.bestSubmission.score}% (80% required)`
                                  : 'Ready to start • Score ≥ 80% to pass'}
                              </p>
                            </div>
                          </div>
                          <span className="px-3 py-1 bg-white/10 text-white text-xs font-bold rounded-lg border border-white/20">
                            IN PROGRESS
                          </span>
                        </Link>
                      )
                    }

                    return (
                      <div
                        key={mod.id}
                        className="bg-zinc-900/20 border border-zinc-800/50 rounded-2xl p-5 flex items-center justify-between opacity-60"
                      >
                        <div className="flex items-center gap-5">
                          <div className="w-12 h-12 bg-zinc-900/50 rounded-xl flex items-center justify-center text-zinc-700">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
                            </svg>
                          </div>
                          <div>
                            <h3 className="font-semibold text-zinc-500">
                              Module {index + 1}: {mod.title}
                            </h3>
                            <p className="text-sm text-zinc-600">
                              Complete Module {index} to unlock
                            </p>
                          </div>
                        </div>
                        <span className="px-3 py-1 bg-zinc-900 text-zinc-600 text-xs font-bold rounded-lg border border-zinc-800">
                          LOCKED
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Sidebar Activity Feed */}
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-white">Recent Activity</h2>
              <div
                className="rounded-[32px] p-8 space-y-6"
                style={{
                  background: 'rgba(17, 24, 39, 0.6)',
                  backdropFilter: 'blur(12px)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                }}
              >
                {submissions.length === 0 ? (
                  <p className="text-sm text-zinc-500">
                    No quiz submissions yet. Start your first module to track your progress!
                  </p>
                ) : (
                  submissions.slice(0, 5).map((sub) => {
                    const modTitle =
                      (sub.modules as { title?: string } | null)?.title ?? 'Module Quiz'
                    return (
                      <div key={sub.id} className="flex gap-4">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center border flex-shrink-0 ${
                            sub.passed
                              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                              : 'bg-red-500/10 border-red-500/20 text-red-400'
                          }`}
                        >
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                            {sub.passed ? (
                              <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                            ) : (
                              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                            )}
                          </svg>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {sub.passed ? 'Quiz Passed' : 'Quiz Attempted'}: {modTitle}
                          </p>
                          <p className="text-xs text-zinc-500">
                            Score: {Number(sub.score)}% (Min: 80%)
                          </p>
                          <p className="text-[10px] text-zinc-600 mt-1 uppercase">
                            {new Date(sub.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              {/* Support Card */}
              <div
                className="rounded-3xl p-6 bg-gradient-to-br from-zinc-900 to-[#030712]"
                style={{ border: '1px solid rgba(255, 255, 255, 0.08)' }}
              >
                <h3 className="font-bold text-white mb-2">Need Help?</h3>
                <p className="text-sm text-zinc-400 mb-4">
                  Contact your HR coordinator for authorization or system issues.
                </p>
                <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                  Status: {profile?.is_authorized ? 'Authorized ✓' : 'Pending Approval'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
