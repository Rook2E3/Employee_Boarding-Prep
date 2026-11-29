export default function LearningLoading() {
  return (
    <div className="min-h-screen bg-[#030712] text-zinc-100 flex flex-col">
      {/* Navbar skeleton */}
      <nav className="sticky top-0 z-40 bg-[#030712]/80 backdrop-blur-md border-b border-zinc-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-zinc-800 rounded-xl animate-pulse" />
              <div className="w-28 h-5 bg-zinc-800 rounded animate-pulse" />
            </div>
            <div className="flex gap-6">
              <div className="w-16 h-4 bg-zinc-800 rounded animate-pulse" />
              <div className="w-20 h-4 bg-zinc-800 rounded animate-pulse" />
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-1 py-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Header skeleton */}
          <div className="flex items-end justify-between">
            <div className="space-y-2">
              <div className="w-48 h-8 bg-zinc-800 rounded-xl animate-pulse" />
              <div className="w-56 h-4 bg-zinc-800/60 rounded animate-pulse" />
            </div>
            <div className="text-right space-y-1">
              <div className="w-16 h-10 bg-zinc-800 rounded animate-pulse ml-auto" />
              <div className="w-20 h-3 bg-zinc-800/60 rounded animate-pulse ml-auto" />
            </div>
          </div>

          {/* Progress bar skeleton */}
          <div className="w-full h-2 bg-zinc-800 rounded-full" />

          {/* Module cards skeleton */}
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="rounded-2xl p-5 h-20 animate-pulse"
                style={{ background: 'rgba(17,24,39,0.6)', border: '1px solid rgba(255,255,255,0.08)' }}
              />
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
