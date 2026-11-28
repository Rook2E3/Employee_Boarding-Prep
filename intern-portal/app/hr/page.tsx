import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Navbar } from '@/components/Navbar'
import { HrInternTable, type InternProgressRow } from '@/components/HrInternTable'
import { ModuleManager, type ManagedQuiz } from '@/components/ModuleManager'
import { QuizResetPanel } from '@/components/QuizResetPanel'
import { mapQuizAttempts } from '@/lib/quiz-attempts'

export default async function HrPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: caller } = await supabase
    .from('profiles')
    .select('full_name, role')
    .eq('id', user.id)
    .single()

  if (!caller || !['hr', 'admin'].includes(caller.role)) {
    redirect('/dashboard')
  }

  const [internsRes, modulesRes, progressRes, submissionsRes, quizzesRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('role', 'intern').order('created_at', { ascending: false }),
    supabase.from('modules').select('*').order('order_index', { ascending: true }),
    supabase.from('progress').select('user_id, module_id, status'),
    supabase.from('submissions').select('id, user_id, module_id, score, passed, created_at').order('created_at', { ascending: false }),
    supabase.from('quizzes').select('id, module_id, question, options, correct_answer'),
  ])

  const internProfiles = internsRes.data ?? []
  const modules = modulesRes.data ?? []
  const progressRows = progressRes.data ?? []
  const submissions = submissionsRes.data ?? []
  const quizzes: ManagedQuiz[] = (quizzesRes.data ?? []).map((q) => ({
    id: q.id,
    module_id: q.module_id,
    question: q.question,
    options: Array.isArray(q.options) ? (q.options as string[]) : [],
    correct_answer: q.correct_answer,
  }))

  const internRows: InternProgressRow[] = internProfiles.map((intern) => {
    const completed = progressRows.filter(
      (p) => p.user_id === intern.id && p.status === 'completed'
    ).length
    const userSubs = submissions.filter((s) => s.user_id === intern.id)
    const avg =
      userSubs.length > 0
        ? Math.round(userSubs.reduce((acc, s) => acc + Number(s.score), 0) / userSubs.length)
        : 0

    return {
      id: intern.id,
      full_name: intern.full_name,
      is_authorized: intern.is_authorized,
      completedModules: completed,
      totalModules: modules.length,
      averageScore: avg,
      attempts: userSubs.length,
    }
  })

  const authorizedCount = internRows.filter((i) => i.is_authorized).length
  const attempts = mapQuizAttempts(submissions, internProfiles, modules)

  return (
    <div className="min-h-screen bg-[#030712] text-zinc-100 flex flex-col relative overflow-x-hidden">
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-zinc-800/20 rounded-full blur-[100px]" />
        <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-zinc-900/40 rounded-full blur-[150px]" />
      </div>

      <Navbar
        fullName={caller.full_name || 'HR Coordinator'}
        role={caller.role}
        activePath="hr"
      />

      <main className="flex-1 relative z-10 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <header>
            <h1 className="text-3xl font-bold text-white tracking-tight">HR Coordinator Panel</h1>
            <p className="text-zinc-400 text-sm mt-1">
              Track all intern progress, authorize readiness, and edit learning modules.
            </p>
          </header>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div
              className="rounded-2xl p-6"
              style={{
                background: 'rgba(17, 24, 39, 0.7)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <p className="text-sm text-zinc-400 mb-1">Total Interns</p>
              <p className="text-3xl font-bold text-white">{internRows.length}</p>
            </div>
            <div
              className="rounded-2xl p-6"
              style={{
                background: 'rgba(17, 24, 39, 0.7)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <p className="text-sm text-zinc-400 mb-1">Authorized Interns</p>
              <p className="text-3xl font-bold text-emerald-400">
                {authorizedCount}/{internRows.length}
              </p>
            </div>
            <div
              className="rounded-2xl p-6"
              style={{
                background: 'rgba(17, 24, 39, 0.7)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <p className="text-sm text-zinc-400 mb-1">Published Modules</p>
              <p className="text-3xl font-bold text-white">{modules.length}</p>
            </div>
          </div>

          {/* Intern Progress Table */}
          <section className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-white">Intern Progress &amp; Authorization</h2>
              <p className="text-xs text-zinc-500">All interns and their module completion &amp; average quiz scores.</p>
            </div>
            <HrInternTable interns={internRows} />
          </section>

          {/* Quiz Reset */}
          <section>
            <QuizResetPanel attempts={attempts} />
          </section>

          {/* Module Editing (HR can create & edit modules, but not delete) */}
          <section>
            <ModuleManager modules={modules} quizzes={quizzes} canDelete={false} />
          </section>
        </div>
      </main>
    </div>
  )
}
