import { LoopsClient } from 'loops'

let _loops: LoopsClient | null = null
function getLoops(): LoopsClient | null {
  if (!process.env.LOOPS_API_KEY) return null
  if (!_loops) _loops = new LoopsClient(process.env.LOOPS_API_KEY)
  return _loops
}

export type SubscribeSource = 'homepage' | 'pricing'

function isDuplicateContactError(err: unknown): boolean {
  // Loops SDK v7 throws (APIError, HTTP 409) when the contact already exists, rather than
  // returning a { message: "...already..." } body like older SDK versions did.
  const status = (err as { statusCode?: number })?.statusCode
  const jsonMsg = String((err as { json?: { message?: string } })?.json?.message ?? '')
  const msg = `${err instanceof Error ? err.message : String(err)} ${jsonMsg}`.toLowerCase()
  return status === 409 || /already|exists/.test(msg)
}

/**
 * Add a lead-magnet email to the Loops list (list capture only — the checklist itself is
 * delivered via Resend in /api/subscribe). A returning email (already a Loops contact) is NOT a
 * failure: the SDK throws a 409 for a duplicate, which we treat as `alreadySubscribed`.
 */
export async function subscribeToLoops(email: string, source: SubscribeSource): Promise<{ ok: boolean; alreadySubscribed?: boolean }> {
  const loops = getLoops()
  if (!loops) return { ok: false }
  try {
    await loops.createContact({ email, properties: { signupSource: source } })
    return { ok: true, alreadySubscribed: false }
  } catch (err) {
    if (isDuplicateContactError(err)) return { ok: true, alreadySubscribed: true }
    console.error('Loops createContact error:', err)
    return { ok: false }
  }
}
