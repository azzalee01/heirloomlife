import { LoopsClient } from 'loops'

let _loops: LoopsClient | null = null
function getLoops(): LoopsClient | null {
  if (!process.env.LOOPS_API_KEY) return null
  if (!_loops) _loops = new LoopsClient(process.env.LOOPS_API_KEY)
  return _loops
}

export type SubscribeSource = 'homepage' | 'pricing'

/** Event fired on a lead-magnet signup. Point a Loops Loop at this event to deliver the checklist. */
export const CHECKLIST_EVENT = 'checklist_requested'

function isDuplicateContactError(err: unknown): boolean {
  // Loops SDK v7 throws (APIError, HTTP 409) when the contact already exists, rather than
  // returning a { message: "...already..." } body like older SDK versions did.
  const status = (err as { statusCode?: number })?.statusCode
  const jsonMsg = String((err as { json?: { message?: string } })?.json?.message ?? '')
  const msg = `${err instanceof Error ? err.message : String(err)} ${jsonMsg}`.toLowerCase()
  return status === 409 || /already|exists/.test(msg)
}

/**
 * Subscribe a lead-magnet email to Loops and fire the checklist event.
 *
 * A returning email (already a Loops contact) is NOT a failure — the SDK throws a 409 for a
 * duplicate, which we treat as `alreadySubscribed`. In both cases we fire the CHECKLIST_EVENT so
 * a Loops Loop can (re)send the checklist; a contact-created trigger alone would never re-fire
 * for an existing contact.
 */
export async function subscribeToLoops(email: string, source: SubscribeSource): Promise<{ ok: boolean; alreadySubscribed?: boolean }> {
  const loops = getLoops()
  if (!loops) return { ok: false }

  let alreadySubscribed = false
  try {
    await loops.createContact({ email, properties: { signupSource: source } })
  } catch (err) {
    if (!isDuplicateContactError(err)) {
      console.error('Loops createContact error:', err)
      return { ok: false }
    }
    alreadySubscribed = true
  }

  // Deliver the checklist via a Loops Loop listening on this event. Non-fatal: the contact is
  // already created, and we don't want to show the user an error if only the event call fails.
  try {
    await loops.sendEvent({ email, eventName: CHECKLIST_EVENT, contactProperties: { signupSource: source } })
  } catch (err) {
    console.error('Loops sendEvent error (non-fatal):', err)
  }

  return { ok: true, alreadySubscribed }
}
