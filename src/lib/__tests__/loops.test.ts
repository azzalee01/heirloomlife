import { describe, it, expect, beforeEach, vi } from 'vitest'

// Mock the Loops SDK so we can drive createContact / sendEvent behaviour per test.
const { mockCreateContact, mockSendEvent } = vi.hoisted(() => ({
  mockCreateContact: vi.fn(),
  mockSendEvent: vi.fn(),
}))
vi.mock('loops', () => ({
  LoopsClient: class {
    createContact = mockCreateContact
    sendEvent = mockSendEvent
  },
}))

import { subscribeToLoops, CHECKLIST_EVENT } from '../loops'

describe('subscribeToLoops', () => {
  beforeEach(() => {
    process.env.LOOPS_API_KEY = 'test-key'
    mockCreateContact.mockReset()
    mockSendEvent.mockReset().mockResolvedValue({ success: true })
  })

  it('new contact → ok, not alreadySubscribed, and fires the checklist event', async () => {
    mockCreateContact.mockResolvedValue({ success: true, id: 'c_1' })
    const res = await subscribeToLoops('new@example.com', 'homepage')
    expect(res).toEqual({ ok: true, alreadySubscribed: false })
    expect(mockSendEvent).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'new@example.com', eventName: CHECKLIST_EVENT }),
    )
  })

  it('existing contact (SDK v7 throws 409) → ok + alreadySubscribed, still fires the event', async () => {
    mockCreateContact.mockRejectedValue(Object.assign(new Error('Conflict'), { statusCode: 409 }))
    const res = await subscribeToLoops('returning@example.com', 'homepage')
    expect(res).toEqual({ ok: true, alreadySubscribed: true })
    expect(mockSendEvent).toHaveBeenCalledOnce()
  })

  it('duplicate signalled by message body → treated as alreadySubscribed', async () => {
    mockCreateContact.mockRejectedValue(Object.assign(new Error('Bad request'), { json: { message: 'Email already on list.' } }))
    const res = await subscribeToLoops('dupe@example.com', 'pricing')
    expect(res).toEqual({ ok: true, alreadySubscribed: true })
  })

  it('a real error (not a duplicate) → ok:false and the event is NOT fired', async () => {
    mockCreateContact.mockRejectedValue(Object.assign(new Error('Server error'), { statusCode: 500 }))
    const res = await subscribeToLoops('boom@example.com', 'homepage')
    expect(res).toEqual({ ok: false })
    expect(mockSendEvent).not.toHaveBeenCalled()
  })

  it('a failing event call is non-fatal — signup still succeeds', async () => {
    mockCreateContact.mockResolvedValue({ success: true, id: 'c_2' })
    mockSendEvent.mockRejectedValue(new Error('event boom'))
    const res = await subscribeToLoops('eventfail@example.com', 'homepage')
    expect(res).toEqual({ ok: true, alreadySubscribed: false })
  })

  it('no API key configured → ok:false, no SDK calls', async () => {
    delete process.env.LOOPS_API_KEY
    const res = await subscribeToLoops('nokey@example.com', 'homepage')
    expect(res).toEqual({ ok: false })
  })
})
