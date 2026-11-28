'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import {
  addQuizQuestion,
  createModule,
  deleteModule,
  deleteQuizQuestion,
  editModule,
} from '@/app/actions/admin'

export interface ManagedModule {
  id: string
  title: string
  content: string
  order_index: number
}

export interface ManagedQuiz {
  id: string
  module_id: string
  question: string
  options: string[]
  correct_answer: string
}

interface ModuleManagerProps {
  modules: ManagedModule[]
  quizzes: ManagedQuiz[]
  canDelete: boolean
}

export function ModuleManager({ modules, quizzes, canDelete }: ModuleManagerProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  // Create / Edit modal state
  const [editingId, setEditingId] = useState<string | 'new' | null>(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [orderIndex, setOrderIndex] = useState(1)

  // Quiz builder state inside edit modal
  const [questionText, setQuestionText] = useState('')
  const [optionsText, setOptionsText] = useState('')
  const [correctAnswer, setCorrectAnswer] = useState('')

  function openNew() {
    setEditingId('new')
    setTitle('')
    setContent('')
    setOrderIndex(modules.length + 1)
  }

  function openEdit(mod: ManagedModule) {
    setEditingId(mod.id)
    setTitle(mod.title)
    setContent(mod.content)
    setOrderIndex(mod.order_index)
    setQuestionText('')
    setOptionsText('')
    setCorrectAnswer('')
  }

  function closeModal() {
    setEditingId(null)
  }

  function handleSaveModule(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const res =
        editingId === 'new'
          ? await createModule({ title, content, order_index: orderIndex })
          : await editModule(editingId!, { title, content, order_index: orderIndex })

      if (!res.success) {
        toast.error(res.error.message)
        return
      }

      toast.success(editingId === 'new' ? 'Module created!' : 'Module updated!')
      closeModal()
      router.refresh()
    })
  }

  function handleDeleteModule(id: string, modTitle: string) {
    if (!confirm(`Delete module "${modTitle}" and all its quizzes?`)) return

    startTransition(async () => {
      const res = await deleteModule(id)
      if (!res.success) {
        toast.error(res.error.message)
        return
      }
      toast.success('Module deleted.')
      router.refresh()
    })
  }

  function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault()
    if (!editingId || editingId === 'new') return

    const options = optionsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)

    startTransition(async () => {
      const res = await addQuizQuestion({
        module_id: editingId,
        question: questionText,
        options,
        correct_answer: correctAnswer.trim(),
      })

      if (!res.success) {
        toast.error(res.error.message)
        return
      }

      toast.success('Quiz question added!')
      setQuestionText('')
      setOptionsText('')
      setCorrectAnswer('')
      router.refresh()
    })
  }

  function handleDeleteQuestion(qId: string) {
    if (!editingId || editingId === 'new') return
    startTransition(async () => {
      const res = await deleteQuizQuestion(qId, editingId)
      if (!res.success) {
        toast.error(res.error.message)
        return
      }
      toast.success('Question removed.')
      router.refresh()
    })
  }

  const activeQuizzes =
    editingId && editingId !== 'new'
      ? quizzes.filter((q) => q.module_id === editingId)
      : []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Learning Modules</h2>
          <p className="text-xs text-zinc-500">Create, edit module content, and manage quiz questions.</p>
        </div>
        <button
          onClick={openNew}
          className="bg-white text-black text-sm font-bold py-2.5 px-5 rounded-xl hover:bg-zinc-200 transition-all cursor-pointer"
        >
          + Add Module
        </button>
      </div>

      {/* Modules Table */}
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
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Order</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Title</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Quiz Questions</th>
                <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {modules.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-sm text-zinc-500">
                    No modules yet. Click &quot;+ Add Module&quot; to create one.
                  </td>
                </tr>
              ) : (
                modules.map((mod) => {
                  const qCount = quizzes.filter((q) => q.module_id === mod.id).length
                  return (
                    <tr key={mod.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4 text-sm text-zinc-400 font-mono">#{mod.order_index}</td>
                      <td className="px-6 py-4 text-sm font-semibold text-white">{mod.title}</td>
                      <td className="px-6 py-4 text-sm text-zinc-400">{qCount} questions</td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button
                          onClick={() => openEdit(mod)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-zinc-800 text-white hover:bg-zinc-700 transition-colors cursor-pointer"
                        >
                          Edit
                        </button>
                        {canDelete && (
                          <button
                            onClick={() => handleDeleteModule(mod.id, mod.title)}
                            disabled={isPending}
                            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-colors cursor-pointer"
                          >
                            Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal for Create / Edit Module + Quizzes */}
      {editingId && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div
            className="w-full max-w-2xl rounded-[28px] p-8 space-y-6 my-8 max-h-[90vh] overflow-y-auto"
            style={{
              background: '#0f172a',
              border: '1px solid rgba(255, 255, 255, 0.12)',
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-white">
                {editingId === 'new' ? 'Create Module' : 'Edit Module'}
              </h3>
              <button
                onClick={closeModal}
                className="text-zinc-400 hover:text-white text-sm cursor-pointer"
              >
                ✕ Close
              </button>
            </div>

            <form onSubmit={handleSaveModule} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="sm:col-span-3 space-y-1.5">
                  <label className="text-xs font-medium text-zinc-400">Title</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Corporate Cybersecurity Essentials"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-zinc-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-400">Order</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={orderIndex}
                    onChange={(e) => setOrderIndex(Number(e.target.value))}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-zinc-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-400">Module Content</label>
                <textarea
                  rows={5}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write the learning material for interns..."
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-zinc-500"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-5 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 text-sm font-semibold hover:bg-zinc-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2.5 rounded-xl bg-white text-black text-sm font-bold hover:bg-zinc-200 disabled:opacity-60 cursor-pointer"
                >
                  {isPending ? 'Saving...' : 'Save Module'}
                </button>
              </div>
            </form>

            {/* Quiz Questions Editor (only when editing an existing module) */}
            {editingId !== 'new' && (
              <div className="pt-6 border-t border-zinc-800 space-y-4">
                <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                  Quiz Questions ({activeQuizzes.length})
                </h4>

                {activeQuizzes.map((q, idx) => (
                  <div
                    key={q.id}
                    className="p-4 rounded-xl bg-zinc-900/70 border border-zinc-800 flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1 text-xs">
                      <p className="text-sm font-medium text-white">
                        {idx + 1}. {q.question}
                      </p>
                      <p className="text-zinc-400">Options: {q.options.join(' | ')}</p>
                      <p className="text-emerald-400 font-semibold">Answer: {q.correct_answer}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(q.id)}
                      disabled={isPending}
                      className="text-xs text-red-400 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}

                <form onSubmit={handleAddQuestion} className="space-y-3 p-4 rounded-xl bg-zinc-900/40 border border-zinc-800">
                  <p className="text-xs font-semibold text-zinc-300">Add New Question</p>
                  <input
                    type="text"
                    required
                    value={questionText}
                    onChange={(e) => setQuestionText(e.target.value)}
                    placeholder="Question text..."
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white"
                  />
                  <textarea
                    rows={3}
                    required
                    value={optionsText}
                    onChange={(e) => setOptionsText(e.target.value)}
                    placeholder="Options (one per line, e.g.&#10;60%&#10;70%&#10;80%&#10;90%)"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white"
                  />
                  <input
                    type="text"
                    required
                    value={correctAnswer}
                    onChange={(e) => setCorrectAnswer(e.target.value)}
                    placeholder="Exact correct option (e.g. 80%)"
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white"
                  />
                  <button
                    type="submit"
                    disabled={isPending}
                    className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold cursor-pointer"
                  >
                    + Add Question
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
