'use client'

export function TakeQuizButton() {
  function handleClick() {
    window.dispatchEvent(new CustomEvent('unlock-quiz'))
    const el = document.getElementById('quiz-section')
    el?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="flex items-center gap-2 px-6 py-2.5 rounded-xl border border-white/10 text-white hover:bg-white/5 transition-all cursor-pointer"
    >
      Take Quiz
    </button>
  )
}
