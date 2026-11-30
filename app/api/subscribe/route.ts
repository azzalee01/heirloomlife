import { NextResponse } from 'next/server'
import { subscribeToLoops, type SubscribeSource } from '@/src/lib/loops'
import { sendChecklistEmail } from '@/src/lib/email'

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const email: unknown = body?.email
  const source: unknown = body?.source

  if (typeof email !== 'string' || !email.includes('@')) {
    return NextResponse.json({ error: 'Invalid email' }, { status: 400 })
  }

  const validSources: SubscribeSource[] = ['homepage', 'pricing']
  const resolvedSource: SubscribeSource = validSources.includes(source as SubscribeSource)
    ? (source as SubscribeSource)
    : 'homepage'

  // Add to the Loops list for list capture — best-effort, never block the user on it.
  const list = await subscribeToLoops(email, resolvedSource)

  // Deliver the checklist via Resend — this is what the form promises, so the response
  // reflects whether the email actually went out.
  const sent = await sendChecklistEmail({ to: email })
  if (!sent) {
    return NextResponse.json({ error: 'Failed to send the checklist' }, { status: 500 })
  }

  return NextResponse.json({ ok: true, alreadySubscribed: list.alreadySubscribed ?? false })
}
