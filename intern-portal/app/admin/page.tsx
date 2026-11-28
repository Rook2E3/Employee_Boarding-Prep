import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Navbar } from '@/components/Navbar'
import { AdminPanelClient } from '@/components/AdminPanelClient'
import { mapQuizAttempts } from '@/lib/quiz-attempts'
import type { ManagedQuiz } from '@/components/ModuleManager'

export default async function AdminPage() {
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

  if (!caller || caller.role !== 'admin') {
    redirect('/dashboard')
  }

  const [usersRes, modulesRes, quizzesRes, progressRes, submissionsRes] = await Promise.all([
    supabase.from('profiles').select('*').order('created_at', { ascending: false }),
    supabase.from('modules').select('*').order('order_index', { ascending: true }),
    supabase.from('quizzes').select('id, module_id, question, options, correct_answer'),
    supabase.from('progress').select('status'),
    supabase
      .from('submissions')
      .select('id, user_id, module_id, score, passed, created_at')
      .order('created_at', { ascending: false }),
  ])

  const users = usersRes.data ?? []
  const modules = modulesRes.data ?? []
  const attempts = mapQuizAttempts(submissionsRes.data ?? [], users, modules)
  const quizzes: ManagedQuiz[] = (quizzesRes.data ?? []).map((q) => ({
    id: q.id,
    module_id: q.module_id,
    question: q.question,
    options: Array.isArray(q.options) ? (q.options as string[]) : [],
    correct_answer: q.correct_answer,
  }))

  const progressRows = progressRes.data ?? []
  const completedCount = progressRows.filter((p) => p.status === 'completed').length
  const completionRate =
    progressRows.length > 0 ? Math.round((completedCount / progressRows.length) * 100) : 0

  return (
    <div className="min-h-screen bg-[#030712] text-zinc-100 flex flex-col relative overflow-x-hidden">
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-24 -left-24 w-[600px] h-[600px] bg-zinc-800/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-zinc-900/40 rounded-full blur-[120px]" />
      </div>

      <Navbar
        fullName={caller.full_name || 'Administrator'}
        role={caller.role}
        activePath="admin"
      />

      <main className="flex-1 relative z-10 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <header>
            <h1 className="text-3xl font-bold text-white tracking-tight">Admin Panel</h1>
            <p className="text-zinc-400 text-sm mt-1">
              System management — users, roles, learning modules, and quizzes.
            </p>
          </header>

          {/* Top Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div
              className="p-6 rounded-2xl"
              style={{
                background: 'rgba(17, 24, 39, 0.7)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <p className="text-sm text-zinc-400 mb-1">Total Active Users</p>
              <p className="text-3xl font-bold text-white">{users.length}</p>
            </div>
            <div
              className="p-6 rounded-2xl"
              style={{
                background: 'rgba(17, 24, 39, 0.7)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <p className="text-sm text-zinc-400 mb-1">Available Modules</p>
              <p className="text-3xl font-bold text-white">{modules.length}</p>
            </div>
            <div
              className="p-6 rounded-2xl"
              style={{
                background: 'rgba(17, 24, 39, 0.7)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <p className="text-sm text-zinc-400 mb-1">Completion Rate</p>
              <p className="text-3xl font-bold text-white">{completionRate}%</p>
            </div>
          </div>

          <AdminPanelClient
            currentUserId={user.id}
            users={users}
            modules={modules}
            quizzes={quizzes}
            attempts={attempts}
            hasServiceKey={Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)}
          />
        </div>
      </main>
    </div>
  )
}
