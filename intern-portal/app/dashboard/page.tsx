import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Navbar } from '@/components/Navbar'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  // Fetch only what the dashboard needs — profile, progress counts, recent submissions
  const [profileRes, modulesRes, progressRes, submissionsRes] = await Promise.all([
    supabase.from('profiles').select('full_name, role, is_authorized').eq('id', user.id).single(),
    supabase.from('modules').select('id', { count: 'exact', head: false }),
    supabase.from('progress').select('module_id, status').eq('user_id', user.id),
    supabase
      .from('submissions')
      .select('id, module_id, score, passed, created_at, modules(title)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(5),
  ])

  const profile = profileRes.data
  const totalModules = modulesRes.data?.length ?? 0
  const progressRows = progressRes.data ?? []
  const submissions = submissionsRes.data ?? []

  const completedCount = progressRows.filter((r) => r.status === 'completed').length
  const progressPercent = totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0

  const averageScore =
    submissions.length > 0
      ? Math.round(submissions.reduce((acc, s) => acc + Number(s.score), 0) / submissions.length)
      : 0

  const firstName = (profile?.full_name || 'Intern').split(' ')[0]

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
        activePath="dashboard"
      />

      <main className="flex-1 relative z-10 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">

          {/* Authorization Banner */}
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

          {/* Welcome */}
          <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2">
              <h1 className="text-4xl font-bold tracking-tight text-white">
                Welcome back, {firstName}!
              </h1>
              <p className="text-zinc-400 max-w-lg">
                You&apos;ve completed {progressPercent}% of your readiness path. Keep pushing forward to reach your goal.
              </p>
            </div>
            <Link
              href="/learning"
              className="bg-white text-black font-semibold px-6 py-3 rounded-xl hover:bg-zinc-200 transition-all flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
              Continue Learning
            </Link>
          </header>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Progress Card */}
            <div
              className="lg:col-span-1 rounded-[32px] p-8"
              style={{
                background: 'rgba(17, 24, 39, 0.6)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-zinc-300">Overall Progress</h2>
                <span className="text-2xl font-bold text-white">{progressPercent}%</span>
              </div>
              <div className="w-full h-4 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800">
                <div
                  className="h-full bg-white rounded-full transition-all duration-700"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <p className="text-xs text-zinc-500 mt-3">
                {completedCount} / {totalModules} modules completed
              </p>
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
                <p className="text-3xl font-bold text-white">{completedCount}/{totalModules}</p>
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

          {/* Recent Activity + Quick Links */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Recent Activity */}
            <div className="lg:col-span-2 space-y-6">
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
                    No quiz submissions yet. Head to{' '}
                    <Link href="/learning" className="underline text-zinc-300 hover:text-white">
                      My Learning
                    </Link>{' '}
                    to start your first module!
                  </p>
                ) : (
                  submissions.map((sub) => {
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
            </div>

            {/* Quick Links Sidebar */}
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-white">Quick Links</h2>

              <Link
                href="/learning"
                className="block rounded-3xl p-6 hover:bg-zinc-800/50 transition-all"
                style={{
                  background: 'rgba(17, 24, 39, 0.6)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                }}
              >
                <div className="w-10 h-10 bg-zinc-800/50 rounded-lg flex items-center justify-center border border-zinc-700/50 mb-3">
                  <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25" />
                  </svg>
                </div>
                <h3 className="font-bold text-white mb-1">My Learning</h3>
                <p className="text-sm text-zinc-500">View all modules and take quizzes</p>
              </Link>

              <Link
                href="/profile"
                className="block rounded-3xl p-6 hover:bg-zinc-800/50 transition-all"
                style={{
                  background: 'rgba(17, 24, 39, 0.6)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                }}
              >
                <div className="w-10 h-10 bg-zinc-800/50 rounded-lg flex items-center justify-center border border-zinc-700/50 mb-3">
                  <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
                  </svg>
                </div>
                <h3 className="font-bold text-white mb-1">Profile</h3>
                <p className="text-sm text-zinc-500">Edit your name and view account info</p>
              </Link>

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
