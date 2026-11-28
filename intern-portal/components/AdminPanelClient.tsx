'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import {
  createUserWithRole,
  deleteUserProfile,
  updateUserRole,
} from '@/app/actions/admin'
import { ModuleManager, type ManagedModule, type ManagedQuiz } from '@/components/ModuleManager'
import { QuizResetPanel, type QuizAttemptRow } from '@/components/QuizResetPanel'

export interface AdminUserRow {
  id: string
  full_name: string
  role: 'intern' | 'hr' | 'admin'
  is_authorized: boolean
  created_at: string
}

interface AdminPanelClientProps {
  currentUserId: string
  users: AdminUserRow[]
  modules: ManagedModule[]
  quizzes: ManagedQuiz[]
  attempts: QuizAttemptRow[]
  hasServiceKey: boolean
}

export function AdminPanelClient({
  currentUserId,
  users,
  modules,
  quizzes,
  attempts,
  hasServiceKey,
}: AdminPanelClientProps) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<'users' | 'modules' | 'quizzes' | 'settings'>('users')
  const [search, setSearch] = useState('')
  const [isPending, startTransition] = useTransition()

  // Add User modal state
  const [showAddUser, setShowAddUser] = useState(false)
  const [newFullName, setNewFullName] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newRole, setNewRole] = useState<'intern' | 'hr' | 'admin'>('intern')

  function handleRoleChange(userId: string, role: 'intern' | 'hr' | 'admin') {
    startTransition(async () => {
      const res = await updateUserRole(userId, role)
      if (!res.success) {
        toast.error(res.error.message)
        return
      }
      toast.success(`Role updated to ${role}.`)
      router.refresh()
    })
  }

  function handleDeleteUser(userId: string, fullName: string) {
    if (!confirm(`Permanently delete profile "${fullName || 'Unnamed User'}" and all their progress?`)) {
      return
    }
    startTransition(async () => {
      const res = await deleteUserProfile(userId)
      if (!res.success) {
        toast.error(res.error.message)
        return
      }
      toast.success(`Deleted user "${fullName || 'Unnamed User'}".`)
      router.refresh()
    })
  }

  function handleCreateUser(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const res = await createUserWithRole({
        fullName: newFullName,
        email: newEmail,
        password: newPassword,
        role: newRole,
      })
      if (!res.success) {
        toast.error(res.error.message)
        return
      }
      toast.success(`Created ${newRole} account for ${newEmail}!`)
      setShowAddUser(false)
      setNewFullName('')
      setNewEmail('')
      setNewPassword('')
      setNewRole('intern')
      router.refresh()
    })
  }

  const filteredUsers = users.filter(
    (u) =>
      u.full_name.toLowerCase().includes(search.toLowerCase()) ||
      u.role.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6">
      {/* Tabs + Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2 bg-zinc-900/60 p-1 rounded-xl border border-zinc-800 w-fit">
          <button
            onClick={() => setActiveTab('users')}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'users' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            User Management
          </button>
          <button
            onClick={() => setActiveTab('modules')}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'modules' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Module &amp; Quiz Settings
          </button>
          <button
            onClick={() => setActiveTab('quizzes')}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'quizzes' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Quiz Reset
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'settings' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
            }`}
          >
            System Settings
          </button>
        </div>

        {activeTab === 'users' && (
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users or roles..."
              className="w-full sm:w-64 bg-zinc-900/50 border border-zinc-800 rounded-xl py-2.5 px-4 text-sm text-white placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-600"
            />
            <button
              onClick={() => setShowAddUser(true)}
              className="bg-white text-black text-sm font-bold py-2.5 px-5 rounded-xl hover:bg-zinc-200 transition-all cursor-pointer whitespace-nowrap"
            >
              + Add User
            </button>
          </div>
        )}
      </div>

      {/* Tab Content */}
      {activeTab === 'users' && (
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
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Role</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/50">
                {filteredUsers.map((u) => {
                  const isSelf = u.id === currentUserId
                  return (
                    <tr key={u.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center font-bold text-xs text-white">
                            {(u.full_name || 'U').charAt(0).toUpperCase()}
                          </div>
                          <span className="text-sm font-medium text-white">
                            {u.full_name || 'Unnamed User'}
                            {isSelf && (
                              <span className="ml-2 text-[10px] text-zinc-500">(You)</span>
                            )}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-zinc-800 border border-white/5 text-zinc-200">
                          {u.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        {u.is_authorized ? (
                          <span className="text-emerald-400">Authorized</span>
                        ) : (
                          <span className="text-zinc-500">Pending</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <select
                            value={u.role}
                            disabled={isPending || isSelf}
                            onChange={(e) =>
                              handleRoleChange(u.id, e.target.value as 'intern' | 'hr' | 'admin')
                            }
                            className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-zinc-500 cursor-pointer disabled:opacity-50"
                          >
                            <option value="intern">Intern</option>
                            <option value="hr">HR</option>
                            <option value="admin">Admin</option>
                          </select>
                          <button
                            type="button"
                            disabled={isPending || isSelf}
                            onClick={() => handleDeleteUser(u.id, u.full_name)}
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'modules' && (
        <ModuleManager modules={modules} quizzes={quizzes} canDelete={true} />
      )}

      {activeTab === 'quizzes' && <QuizResetPanel attempts={attempts} />}

      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Create Account & Role Card */}
          <div
            className="rounded-[24px] p-8 space-y-6"
            style={{
              background: 'rgba(17, 24, 39, 0.7)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
            }}
          >
            <div>
              <h2 className="text-xl font-bold text-white">Create User &amp; Assign Role</h2>
              <p className="text-xs text-zinc-400 mt-1">
                Provision a new Intern, HR, or Admin account with email, password, and role at once.
              </p>
            </div>

            {!hasServiceKey && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
                Add <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code> to{' '}
                <code className="font-mono">.env.local</code> and restart the server to enable creating auth users.
              </div>
            )}

            <form onSubmit={handleCreateUser} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-400">Full Name</label>
                <input
                  type="text"
                  required
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  placeholder="e.g. Jordan Davis"
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-400">Email Address</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="user@company.com"
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-400">Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-400">Role</label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as 'intern' | 'hr' | 'admin')}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white cursor-pointer"
                  >
                    <option value="intern">Intern</option>
                    <option value="hr">HR</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={isPending}
                className="w-full py-3 bg-white text-black font-bold rounded-xl hover:bg-zinc-200 transition-all disabled:opacity-60 cursor-pointer"
              >
                {isPending ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          </div>

          {/* RBAC Policy Reference */}
          <div
            className="rounded-[24px] p-8 space-y-5"
            style={{
              background: 'rgba(17, 24, 39, 0.7)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
            }}
          >
            <h2 className="text-xl font-bold text-white">RBAC Permissions Overview</h2>
            <div className="space-y-4 text-sm">
              <div className="p-4 rounded-xl bg-zinc-900/50 border border-zinc-800">
                <p className="font-semibold text-white mb-1">Intern</p>
                <p className="text-xs text-zinc-400">
                  Access modules, click Take Quiz to attempt once (80% pass rule), view own progress only, edit own profile. Cannot edit modules or view other interns.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-zinc-900/50 border border-zinc-800">
                <p className="font-semibold text-white mb-1">HR Coordinator</p>
                <p className="text-xs text-zinc-400">
                  View all interns&apos; progress &amp; scores, authorize/revoke interns, reset taken quizzes, create &amp; edit modules and quizzes. Cannot access Admin Panel.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-zinc-900/50 border border-zinc-800">
                <p className="font-semibold text-white mb-1">Administrator</p>
                <p className="text-xs text-zinc-400">
                  Full system access — create accounts with any role, delete user profiles, delete modules, reset quizzes, and manage roles.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Add User Modal (from User Management tab) */}
      {showAddUser && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className="w-full max-w-md rounded-[28px] p-8 space-y-5"
            style={{
              background: '#0f172a',
              border: '1px solid rgba(255, 255, 255, 0.12)',
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-white">Add New User</h3>
              <button
                onClick={() => setShowAddUser(false)}
                className="text-zinc-400 hover:text-white text-sm cursor-pointer"
              >
                ✕ Close
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-400">Full Name</label>
                <input
                  type="text"
                  required
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-400">Email</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="user@company.com"
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-400">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-400">Role</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as 'intern' | 'hr' | 'admin')}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white cursor-pointer"
                >
                  <option value="intern">Intern</option>
                  <option value="hr">HR</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddUser(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 rounded-xl bg-white text-black text-sm font-bold hover:bg-zinc-200 cursor-pointer"
                >
                  {isPending ? 'Creating...' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
