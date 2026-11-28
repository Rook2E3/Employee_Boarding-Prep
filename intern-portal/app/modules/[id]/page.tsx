import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Navbar } from '@/components/Navbar'
import { QuizSection, type ClientQuizQuestion } from '@/components/QuizSection'
import { TakeQuizButton } from '@/components/TakeQuizButton'

export default async function ModulePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Fetch current module, all modules (for sidebar), user profile, quizzes, progress, and last submission
  const [profileRes, moduleRes, allModulesRes, quizzesRes, progressRes, lastSubRes] =
    await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).single(),
      supabase.from('modules').select('*').eq('id', id).maybeSingle(),
      supabase.from('modules').select('id, title, order_index').order('order_index', { ascending: true }),
      // IMPORTANT: Never select correct_answer for client rendering
      supabase.from('quizzes').select('id, question, options').eq('module_id', id),
      supabase.from('progress').select('module_id, status').eq('user_id', user.id),
      supabase
        .from('submissions')
        .select('score, passed')
        .eq('user_id', user.id)
        .eq('module_id', id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ])

  const currentModule = moduleRes.data
  if (!currentModule) {
    notFound()
  }

  const profile = profileRes.data
  const allModules = allModulesRes.data ?? []
  const progressMap = new Map<string, string>(
    (progressRes.data ?? []).map((p) => [p.module_id, p.status])
  )

  const clientQuestions: ClientQuizQuestion[] = (quizzesRes.data ?? []).map((q) => ({
    id: q.id,
    question: q.question,
    options: Array.isArray(q.options) ? (q.options as string[]) : [],
  }))

  const currentIndex = allModules.findIndex((m) => m.id === currentModule.id)
  const prevModule = currentIndex > 0 ? allModules[currentIndex - 1] : null
  const nextModule =
    currentIndex >= 0 && currentIndex < allModules.length - 1
      ? allModules[currentIndex + 1]
      : null

  const completedCount = allModules.filter((m) => progressMap.get(m.id) === 'completed').length
  const overallPercent =
    allModules.length > 0 ? Math.round((completedCount / allModules.length) * 100) : 0

  return (
    <div className="min-h-screen bg-[#030712] text-zinc-100 flex flex-col relative overflow-x-hidden">
      {/* Background Decorative Elements */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-zinc-800/30 rounded-full blur-[100px]" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-zinc-900/50 rounded-full blur-[120px]" />
      </div>

      <Navbar
        fullName={profile?.full_name ?? 'Intern'}
        role={profile?.role ?? 'intern'}
        activePath="modules"
      />

      <main className="flex-1 relative z-10 py-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb & Progress */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <nav className="flex" aria-label="Breadcrumb">
              <ol className="flex items-center space-x-2 text-sm">
                <li>
                  <Link href="/dashboard" className="text-zinc-500 hover:text-zinc-300 transition-colors">
                    Dashboard
                  </Link>
                </li>
                <li className="text-zinc-700">/</li>
                <li className="text-zinc-100 font-medium">{currentModule.title}</li>
              </ol>
            </nav>

            <div className="flex items-center gap-4 bg-zinc-900/40 px-4 py-2 rounded-full border border-white/5">
              <div className="flex flex-col">
                <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest">
                  Overall Progress
                </span>
                <span className="text-sm text-white font-bold">{overallPercent}% Complete</span>
              </div>
              <div className="w-32 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                <div className="h-full bg-white" style={{ width: `${overallPercent}%` }} />
              </div>
            </div>
          </div>

          {/* Module Title */}
          <div className="mb-10">
            <h1 className="text-3xl md:text-4xl font-bold text-white tracking-tight mb-3">
              {currentModule.title}
            </h1>
            <p className="text-zinc-400 text-sm">
              Module {currentIndex + 1} of {allModules.length}
            </p>
          </div>

          {/* Main Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <div className="lg:col-span-3 space-y-8">
              {/* Content Card */}
              <div
                className="rounded-[24px] overflow-hidden"
                style={{
                  background: 'rgba(17, 24, 39, 0.7)',
                  backdropFilter: 'blur(12px)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                }}
              >
                <div className="p-8 md:p-10">
                  <div className="text-zinc-300 leading-relaxed whitespace-pre-wrap">
                    {currentModule.content || 'No content provided for this module.'}
                  </div>
                </div>

                {/* Navigation Footer */}
                <div className="bg-zinc-900/50 border-t border-white/5 p-6 flex items-center justify-between">
                  {prevModule ? (
                    <Link
                      href={`/modules/${prevModule.id}`}
                      className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-all"
                    >
                      <span>← Previous</span>
                    </Link>
                  ) : (
                    <div />
                  )}

                  <div className="flex items-center gap-3">
                    <TakeQuizButton />
                    {nextModule && (
                      <Link
                        href={`/modules/${nextModule.id}`}
                        className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white text-black font-semibold hover:bg-zinc-200 transition-all"
                      >
                        <span>Next Module →</span>
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              {/* Quiz Section */}
              <QuizSection
                moduleId={currentModule.id}
                moduleTitle={currentModule.title}
                questions={clientQuestions}
                lastSubmission={
                  lastSubRes.data
                    ? {
                        score: Number(lastSubRes.data.score),
                        passed: lastSubRes.data.passed,
                      }
                    : null
                }
              />
            </div>

            {/* Sidebar */}
            <aside className="space-y-6">
              <div
                className="rounded-[24px] p-6"
                style={{
                  background: 'rgba(17, 24, 39, 0.7)',
                  backdropFilter: 'blur(12px)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                }}
              >
                <h2 className="text-sm font-bold text-white mb-4 uppercase tracking-widest">
                  Module Contents
                </h2>
                <div className="space-y-2">
                  {allModules.map((mod, idx) => {
                    const isCurrent = mod.id === currentModule.id
                    const isCompleted = progressMap.get(mod.id) === 'completed'
                    return (
                      <Link
                        key={mod.id}
                        href={`/modules/${mod.id}`}
                        className={`w-full flex items-center justify-between p-3 rounded-xl text-sm transition-colors ${
                          isCurrent
                            ? 'bg-white text-black font-semibold'
                            : isCompleted
                              ? 'bg-zinc-800/50 text-white border border-white/10 hover:bg-zinc-800'
                              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/30'
                        }`}
                      >
                        <span className="truncate">
                          {idx + 1}. {mod.title}
                        </span>
                        {isCompleted && !isCurrent && (
                          <span className="text-emerald-400 text-xs font-bold ml-2">✓</span>
                        )}
                      </Link>
                    )
                  })}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>
    </div>
  )
}
