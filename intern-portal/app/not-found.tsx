import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#030712] flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-zinc-800/30 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-zinc-900/50 rounded-full blur-[120px] pointer-events-none" />

      <div
        className="z-10 w-full max-w-md rounded-[32px] p-10 shadow-2xl text-center"
        style={{
          background: 'rgba(17, 24, 39, 0.7)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(255,255,255,0.1)',
        }}
      >
        {/* 404 badge */}
        <div className="inline-flex items-center justify-center w-16 h-16 bg-zinc-800 border border-white/5 rounded-2xl mb-6">
          <span className="text-2xl font-bold text-zinc-400" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            404
          </span>
        </div>

        <h1 className="text-2xl font-bold text-white mb-2" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
          Page Not Found
        </h1>
        <p className="text-zinc-400 text-sm mb-8 leading-relaxed">
          The page you&apos;re looking for doesn&apos;t exist or you don&apos;t have permission to view it.
        </p>

        <Link
          href="/dashboard"
          className="inline-block w-full py-3 px-6 bg-white text-zinc-900 font-semibold rounded-xl hover:bg-zinc-100 transition-colors duration-200"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  )
}
