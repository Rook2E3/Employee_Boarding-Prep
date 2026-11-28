'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { submitQuiz, type QuizResult } from '@/app/actions/quiz'

export interface ClientQuizQuestion {
  id: string
  question: string
  options: string[]
}

interface QuizSectionProps {
  moduleId: string
  moduleTitle: string
  questions: ClientQuizQuestion[]
  lastSubmission: { score: number; passed: boolean } | null
}

export function QuizSection({
  moduleId,
  moduleTitle,
  questions,
  lastSubmission,
}: QuizSectionProps) {
  const router = useRouter()
  const [hasStarted, setHasStarted] = useState(false)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [result, setResult] = useState<QuizResult | null>(null)
  const [isPending, startTransition] = useTransition()

  // Allow the top "Take Quiz" link/button in the module card to unlock the quiz too
  useEffect(() => {
    function onUnlockQuiz() {
      setHasStarted(true)
    }
    window.addEventListener('unlock-quiz', onUnlockQuiz)
    return () => window.removeEventListener('unlock-quiz', onUnlockQuiz)
  }, [])

  // If HR/Admin resets the quiz while user is looking or refreshes, clear local result when lastSubmission becomes null
  useEffect(() => {
    if (!lastSubmission && result) {
      // keep local result if just submitted; only reset if needed on reload
    }
  }, [lastSubmission, result])

  function handleSelect(questionId: string, option: string) {
    if (result || lastSubmission) return
    setAnswers((prev) => ({ ...prev, [questionId]: option }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    startTransition(async () => {
      const res = await submitQuiz(moduleId, answers)
      if (!res.success) {
        toast.error(res.error.message)
        return
      }

      setResult(res.data)
      if (res.data.passed) {
        toast.success(`Passed with ${res.data.score}%! Module completed.`)
      } else {
        toast.error(`Scored ${res.data.score}%. Review the correct answers below.`)
      }
      router.refresh()
    })
  }

  if (questions.length === 0) {
    return (
      <section
        id="quiz-section"
        className="rounded-[24px] p-8 md:p-10 border-l-4 border-zinc-500"
        style={{
          background: 'rgba(17, 24, 39, 0.7)',
          backdropFilter: 'blur(12px)',
          borderTop: '1px solid rgba(255, 255, 255, 0.1)',
          borderRight: '1px solid rgba(255, 255, 255, 0.1)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        }}
      >
        <h3 className="text-xl font-bold text-white mb-2">Knowledge Check</h3>
        <p className="text-zinc-400 text-sm">No quiz questions have been added to this module yet.</p>
      </section>
    )
  }

  // Case 1: Already taken on a previous visit (no fresh feedback in memory)
  if (lastSubmission && !result) {
    return (
      <section
        id="quiz-section"
        className="rounded-[24px] p-8 md:p-10 border-l-4 border-zinc-500 space-y-4"
        style={{
          background: 'rgba(17, 24, 39, 0.7)',
          backdropFilter: 'blur(12px)',
          borderTop: '1px solid rgba(255, 255, 255, 0.1)',
          borderRight: '1px solid rgba(255, 255, 255, 0.1)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        }}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold text-white">{moduleTitle} Knowledge Check</h3>
            <p className="text-zinc-400 text-sm mt-1">
              You have already completed this quiz. Each quiz can only be taken once unless reset by HR or Admin.
            </p>
          </div>
          <span className="px-3 py-1 bg-zinc-800 text-zinc-300 rounded-full text-xs font-medium border border-white/5 uppercase">
            Locked
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-zinc-900/60 border border-zinc-800 flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-500 uppercase tracking-widest font-bold">Recorded Score</p>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-2xl font-bold text-white">{lastSubmission.score}%</span>
              {lastSubmission.passed ? (
                <span className="text-xs font-bold text-emerald-400 bg-emerald-400/10 px-2.5 py-1 rounded">
                  PASS
                </span>
              ) : (
                <span className="text-xs font-bold text-red-400 bg-red-400/10 px-2.5 py-1 rounded">
                  FAIL
                </span>
              )}
            </div>
          </div>
          <p className="text-xs text-zinc-500 max-w-xs text-right">
            Need a retake? Contact your HR coordinator or Admin to reset this quiz attempt.
          </p>
        </div>
      </section>
    )
  }

  // Case 2: Not started yet — intern MUST click "Take Quiz" before accessing or choosing answers
  if (!hasStarted && !result) {
    return (
      <section
        id="quiz-section"
        className="rounded-[24px] p-8 md:p-10 border-l-4 border-zinc-500"
        style={{
          background: 'rgba(17, 24, 39, 0.7)',
          backdropFilter: 'blur(12px)',
          borderTop: '1px solid rgba(255, 255, 255, 0.1)',
          borderRight: '1px solid rgba(255, 255, 255, 0.1)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h3 className="text-xl font-bold text-white">{moduleTitle} Knowledge Check</h3>
            <p className="text-zinc-400 text-sm mt-1">
              {questions.length} questions • Score 80% or higher to pass • 1 attempt only.
            </p>
            <p className="text-xs text-zinc-500 mt-2">
              Read the module content carefully above, then click Take Quiz when you are ready.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setHasStarted(true)}
            className="px-7 py-3 bg-white text-black font-bold rounded-xl hover:bg-zinc-200 transition-all cursor-pointer whitespace-nowrap"
          >
            Take Quiz
          </button>
        </div>
      </section>
    )
  }

  // Case 3: Active quiz OR immediately after submission (showing feedback & correct answers if wrong)
  const feedbackMap = new Map(result?.feedback.map((f) => [f.questionId, f]) ?? [])
  const isLocked = result !== null

  return (
    <section
      id="quiz-section"
      className="rounded-[24px] p-8 md:p-10 border-l-4 border-zinc-500"
      style={{
        background: 'rgba(17, 24, 39, 0.7)',
        backdropFilter: 'blur(12px)',
        borderTop: '1px solid rgba(255, 255, 255, 0.1)',
        borderRight: '1px solid rgba(255, 255, 255, 0.1)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
      }}
    >
      <div className="flex items-center justify-between mb-8">
        <div>
          <h3 className="text-xl font-bold text-white">{moduleTitle} Knowledge Check</h3>
          <p className="text-zinc-400 text-sm">
            {isLocked
              ? `Submitted (${result.correctCount}/${result.totalCount} correct). Quiz is now locked.`
              : 'Score 80% or higher to complete this module and unlock the next one.'}
          </p>
        </div>
        <span className="px-3 py-1 bg-zinc-800 text-zinc-300 rounded-full text-xs font-medium border border-white/5 uppercase tracking-tighter">
          {isLocked ? 'Submitted' : 'In Progress'}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {questions.map((q, qIndex) => {
          const fb = feedbackMap.get(q.id)
          return (
            <div key={q.id} className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <p className="text-zinc-200 font-medium">
                  {qIndex + 1}. {q.question}
                </p>
                {fb && (
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded whitespace-nowrap ${
                      fb.isCorrect
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-red-500/10 text-red-400 border border-red-500/20'
                    }`}
                  >
                    {fb.isCorrect ? 'Correct' : 'Incorrect'}
                  </span>
                )}
              </div>

              <div className="space-y-3">
                {q.options.map((option) => {
                  const isSelected = answers[q.id] === option
                  const isRightOption = fb?.correctAnswer === option

                  let optionStyle =
                    'border-white/5 bg-zinc-800/20 hover:bg-zinc-800/40'

                  if (fb) {
                    if (isRightOption) {
                      optionStyle = 'border-emerald-500/50 bg-emerald-500/10'
                    } else if (isSelected && !fb.isCorrect) {
                      optionStyle = 'border-red-500/50 bg-red-500/10'
                    } else {
                      optionStyle = 'border-white/5 bg-zinc-900/30 opacity-60'
                    }
                  } else if (isSelected) {
                    optionStyle = 'border-zinc-500 bg-zinc-800/60'
                  }

                  return (
                    <label
                      key={option}
                      className={`flex items-center justify-between gap-4 p-4 rounded-xl border transition-all ${
                        isLocked ? 'cursor-default' : 'cursor-pointer'
                      } ${optionStyle}`}
                    >
                      <div className="flex items-center gap-4">
                        <input
                          type="radio"
                          name={`question-${q.id}`}
                          value={option}
                          checked={isSelected}
                          onChange={() => handleSelect(q.id, option)}
                          disabled={isPending || isLocked}
                          className="w-5 h-5 accent-white"
                        />
                        <span className={isSelected || isRightOption ? 'text-zinc-100' : 'text-zinc-400'}>
                          {option}
                        </span>
                      </div>
                      {fb && isRightOption && !fb.isCorrect && (
                        <span className="text-xs font-semibold text-emerald-400">
                          Correct Answer
                        </span>
                      )}
                    </label>
                  )
                })}
              </div>

              {/* Explicit callout if the user answered incorrectly */}
              {fb && !fb.isCorrect && (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300">
                  <strong>Correct Answer:</strong> {fb.correctAnswer}
                </div>
              )}
            </div>
          )
        })}

        <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {result && (
              <div className="flex flex-col">
                <span className="text-xs text-zinc-500 uppercase tracking-widest font-bold">
                  Your Score
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-bold text-white">{result.score}%</span>
                  {result.passed ? (
                    <span className="text-xs font-bold text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded">
                      PASS
                    </span>
                  ) : (
                    <span className="text-xs font-bold text-red-400 bg-red-400/10 px-2 py-0.5 rounded">
                      FAIL (Need 80%)
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {!isLocked && (
            <button
              type="submit"
              disabled={isPending}
              className="px-8 py-3 bg-zinc-100 text-black font-bold rounded-xl hover:bg-white transition-all shadow-lg disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {isPending ? 'Grading...' : 'Submit Quiz'}
            </button>
          )}
        </div>
      </form>
    </section>
  )
}
