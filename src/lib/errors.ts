/**
 * Server errors come back as Postgres exceptions whose message is a stable code
 * ('code_locked', 'own_listing', …). This pulls that code out of any thrown value.
 */
export function serverErrorCode(error: unknown): string {
  const message = error instanceof Error ? error.message : String((error as { message?: unknown } | null)?.message ?? '');
  return /^[a-z_]+/.exec(message.trim())?.[0] ?? '';
}
