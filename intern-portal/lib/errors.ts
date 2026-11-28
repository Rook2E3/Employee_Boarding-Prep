// ─────────────────────────────────────────────────────────────
// Global Error Types & Normalizer
// See: Implementation.md § Phase 5 — Error Handling
// ─────────────────────────────────────────────────────────────

export type ErrorCode =
  | 'AUTH_INVALID_CREDENTIALS'
  | 'AUTH_UNAUTHORIZED'
  | 'AUTH_FORBIDDEN'
  | 'DB_NOT_FOUND'
  | 'DB_QUERY_FAILED'
  | 'QUIZ_SUBMISSION_FAILED'
  | 'VALIDATION_ERROR'
  | 'UNKNOWN_ERROR'

export interface AppError {
  code: ErrorCode
  message: string
  details?: unknown
}

/** Supabase PostgrestError shape (duck-typed, not imported to keep lib lightweight) */
interface PostgrestError {
  code: string
  message: string
  details?: string | null
  hint?: string | null
}

function isPostgrestError(err: unknown): err is PostgrestError {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    'message' in err &&
    typeof (err as PostgrestError).code === 'string'
  )
}

/**
 * Normalizes any caught value into a typed `AppError`.
 * Always call this inside every catch block.
 *
 * @example
 * try { ... } catch (err) { return { success: false, error: toAppError(err) } }
 */
export function toAppError(err: unknown): AppError {
  // Log the raw error server-side for debugging / deployment logs
  console.error('[AppError]', err)

  if (isPostgrestError(err)) {
    // Supabase DB errors
    if (err.code === 'PGRST116') {
      return { code: 'DB_NOT_FOUND', message: 'The requested record was not found.', details: err }
    }
    if (err.code === '23505') {
      return { code: 'VALIDATION_ERROR', message: 'This record already exists.', details: err }
    }
    return { code: 'DB_QUERY_FAILED', message: err.message || 'A database error occurred.', details: err }
  }

  if (err instanceof Error) {
    // Map well-known auth error messages from Supabase Auth
    if (err.message.toLowerCase().includes('invalid login credentials')) {
      return { code: 'AUTH_INVALID_CREDENTIALS', message: 'Invalid email or password.' }
    }
    if (err.message.toLowerCase().includes('not authenticated')) {
      return { code: 'AUTH_UNAUTHORIZED', message: 'You must be logged in to do that.' }
    }
    return { code: 'UNKNOWN_ERROR', message: err.message, details: err.stack }
  }

  return { code: 'UNKNOWN_ERROR', message: 'An unexpected error occurred. Please try again.' }
}
