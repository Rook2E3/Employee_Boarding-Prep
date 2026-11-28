'use client'

// global-error.tsx catches errors inside the root layout itself.
// It MUST include its own <html> and <body> tags.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: '#030712', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', fontFamily: 'Inter, sans-serif' }}>
        <div style={{ textAlign: 'center', padding: '2rem', maxWidth: '400px' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⚠️</div>
          <h1 style={{ color: '#fff', fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>
            Critical Error
          </h1>
          <p style={{ color: '#71717a', fontSize: '0.875rem', marginBottom: '2rem', lineHeight: 1.6 }}>
            {error.message || 'The application encountered a critical error.'}
          </p>
          <button
            onClick={reset}
            style={{
              padding: '0.75rem 2rem',
              background: '#fff',
              color: '#09090b',
              fontWeight: 600,
              borderRadius: '0.75rem',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.9rem',
            }}
          >
            Reload App
          </button>
        </div>
      </body>
    </html>
  )
}
