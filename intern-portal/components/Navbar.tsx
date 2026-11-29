import Link from 'next/link'
import { logout } from '@/app/actions/auth'

interface NavbarProps {
  fullName: string
  role: 'intern' | 'hr' | 'admin'
  activePath: 'dashboard' | 'learning' | 'modules' | 'hr' | 'admin'
}

export function Navbar({ fullName, role, activePath }: NavbarProps) {
  const displayName = fullName || 'User'
  const roleLabel =
    role === 'admin' ? 'Administrator' : role === 'hr' ? 'HR Coordinator' : 'Intern'

  return (
    <nav className="sticky top-0 z-40 bg-[#030712]/80 backdrop-blur-md border-b border-zinc-800/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* Brand */}
          <Link href={role === 'admin' ? '/admin' : role === 'hr' ? '/hr' : '/dashboard'} className="flex items-center gap-3">
            <div className="w-10 h-10 bg-zinc-800 flex items-center justify-center rounded-xl border border-white/5 shadow-inner">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.438 60.438 0 0 0-.491 6.347A48.62 48.62 0 0 1 12 20.904a48.62 48.62 0 0 1 8.232-4.41 60.46 60.46 0 0 0-.491-6.347m-15.482 0a50.636 50.636 0 0 0-2.658-.813A59.906 59.906 0 0 1 12 3.493a59.903 59.903 0 0 1 10.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.717 50.717 0 0 1 12 13.489a50.702 50.702 0 0 1 7.74-3.342M6.75 15a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm0 0v-3.675A55.378 55.378 0 0 1 12 8.443m-7.007 11.55A5.981 5.981 0 0 0 6.75 15.75v-1.5" />
              </svg>
            </div>
            <span className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-zinc-400">
              Intern Portal
            </span>
          </Link>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center gap-8">
            <Link
              href="/dashboard"
              className={`flex items-center gap-2 text-sm transition-colors ${
                activePath === 'dashboard'
                  ? 'text-white font-semibold border-b-2 border-white pb-1'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Dashboard
            </Link>
            <Link
              href="/learning"
              className={`flex items-center gap-2 text-sm transition-colors ${
                activePath === 'learning'
                  ? 'text-white font-semibold border-b-2 border-white pb-1'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              My Learning
            </Link>
            {(role === 'hr' || role === 'admin') && (
              <Link
                href="/hr"
                className={`flex items-center gap-2 text-sm transition-colors ${
                  activePath === 'hr'
                    ? 'text-white font-semibold border-b-2 border-white pb-1'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                HR Panel
              </Link>
            )}
            {role === 'admin' && (
              <Link
                href="/admin"
                className={`flex items-center gap-2 text-sm transition-colors ${
                  activePath === 'admin'
                    ? 'text-white font-semibold border-b-2 border-white pb-1'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Admin Panel
              </Link>
            )}
          </div>

          {/* User & Logout */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 pl-4 border-l border-zinc-800">
              <Link
                href="/profile"
                title="Profile Settings"
                className="flex items-center gap-3 hover:opacity-80 transition-opacity"
              >
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-semibold text-white leading-tight">{displayName}</p>
                  <p className="text-xs text-zinc-500">{roleLabel}</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-sm font-bold text-zinc-200">
                  {displayName.charAt(0).toUpperCase()}
                </div>
              </Link>
              <form action={logout}>
                <button
                  type="submit"
                  title="Sign Out"
                  className="p-2 text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" />
                  </svg>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </nav>
  )
}
