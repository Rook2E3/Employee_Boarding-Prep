'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { updateProfile } from '@/app/actions/profile'

interface ProfileFormProps {
  initialFullName: string
  email: string
  role: string
  isAuthorized: boolean
}

export function ProfileForm({
  initialFullName,
  email,
  role,
  isAuthorized,
}: ProfileFormProps) {
  const router = useRouter()
  const [fullName, setFullName] = useState(initialFullName)
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData()
    formData.set('fullName', fullName)

    startTransition(async () => {
      const res = await updateProfile(formData)
      if (!res.success) {
        toast.error(res.error.message)
        return
      }
      toast.success('Profile updated successfully.')
      router.refresh()
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <label htmlFor="email" className="block text-sm font-medium text-zinc-300">
          Email Address
        </label>
        <input
          id="email"
          type="email"
          value={email}
          disabled
          className="w-full bg-zinc-900/40 border border-zinc-800 rounded-xl py-3 px-4 text-zinc-500 cursor-not-allowed"
        />
        <p className="text-xs text-zinc-600">Email is managed by your administrator.</p>
      </div>

      <div className="space-y-2">
        <label htmlFor="fullName" className="block text-sm font-medium text-zinc-300">
          Full Name
        </label>
        <input
          id="fullName"
          name="fullName"
          type="text"
          required
          minLength={2}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          disabled={isPending}
          placeholder="Your full name"
          className="w-full bg-zinc-900/50 border border-zinc-700/50 rounded-xl py-3 px-4 text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-600 transition-all disabled:opacity-50"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
        <div className="rounded-xl p-4 bg-zinc-900/40 border border-zinc-800">
          <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Role</p>
          <p className="text-sm font-semibold text-white capitalize">{role}</p>
        </div>
        <div className="rounded-xl p-4 bg-zinc-900/40 border border-zinc-800">
          <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">HR Authorization</p>
          <p className={`text-sm font-semibold ${isAuthorized ? 'text-emerald-400' : 'text-amber-400'}`}>
            {isAuthorized ? 'Authorized' : 'Pending HR Approval'}
          </p>
        </div>
      </div>

      <div className="pt-2 flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="px-6 py-3 bg-white text-black font-semibold rounded-xl hover:bg-zinc-200 transition-all disabled:opacity-60 cursor-pointer"
        >
          {isPending ? 'Saving...' : 'Save Profile'}
        </button>
      </div>
    </form>
  )
}
