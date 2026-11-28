import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Navbar } from '@/components/Navbar'
import { ProfileForm } from '@/components/ProfileForm'

export default async function ProfilePage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role, is_authorized')
    .eq('id', user.id)
    .single()

  return (
    <div className="min-h-screen bg-[#030712] text-zinc-100 flex flex-col relative overflow-x-hidden">
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-zinc-800/20 rounded-full blur-[100px]" />
        <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-zinc-900/40 rounded-full blur-[150px]" />
      </div>

      <Navbar
        fullName={profile?.full_name ?? 'User'}
        role={profile?.role ?? 'intern'}
        activePath="dashboard"
      />

      <main className="flex-1 relative z-10 py-10">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white tracking-tight">Profile Settings</h1>
              <p className="text-zinc-400 text-sm mt-1">
                Manage your personal account details.
              </p>
            </div>
            <Link
              href="/dashboard"
              className="text-sm text-zinc-400 hover:text-white transition-colors"
            >
              ← Back to Dashboard
            </Link>
          </div>

          <div
            className="rounded-[32px] p-8"
            style={{
              background: 'rgba(17, 24, 39, 0.7)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
            }}
          >
            <ProfileForm
              initialFullName={profile?.full_name ?? ''}
              email={user.email ?? ''}
              role={profile?.role ?? 'intern'}
              isAuthorized={profile?.is_authorized ?? false}
            />
          </div>
        </div>
      </main>
    </div>
  )
}
