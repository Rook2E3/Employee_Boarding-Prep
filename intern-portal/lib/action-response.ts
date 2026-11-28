import type { AppError } from '@/lib/errors'

/**
 * Standard return type for every Server Action in this app.
 * Never throw from a Server Action — always return ActionResult<T>.
 *
 * @example
 * export async function myAction(): Promise<ActionResult<string>> {
 *   try {
 *     return { success: true, data: 'done' }
 *   } catch (err) {
 *     return { success: false, error: toAppError(err) }
 *   }
 * }
 */
export type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: AppError }
