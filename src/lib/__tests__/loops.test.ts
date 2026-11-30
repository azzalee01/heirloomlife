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

import { subscribeToLoops } from '../loops'

describe('subscribeToLoops', () => {
  beforeEach(() => {
    process.env.LOOPS_API_KEY = 'test-key'
    mockCreateContact.mockReset()
    mockSendEvent.mockReset().mockResolvedValue({ success: true })
  })

  it('new contact → ok, not alreadySubscribed', async () => {
    mockCreateContact.mockResolvedValue({ success: true, id: 'c_1' })
    const res = await subscribeToLoops('new@example.com', 'homepage')
    expect(res).toEqual({ ok: true, alreadySubscribed: false })
  })

  it('existing contact (SDK v7 throws 409) → ok + alreadySubscribed', async () => {
    mockCreateContact.mockRejectedValue(Object.assign(new Error('Conflict'), { statusCode: 409 }))
    const res = await subscribeToLoops('returning@example.com', 'homepage')
    expect(res).toEqual({ ok: true, alreadySubscribed: true })
  })

  it('duplicate signalled by message body → treated as alreadySubscribed', async () => {
    mockCreateContact.mockRejectedValue(Object.assign(new Error('Bad request'), { json: { message: 'Email already on list.' } }))
    const res = await subscribeToLoops('dupe@example.com', 'pricing')
    expect(res).toEqual({ ok: true, alreadySubscribed: true })
  })

  it('a real error (not a duplicate) → ok:false', async () => {
    mockCreateContact.mockRejectedValue(Object.assign(new Error('Server error'), { statusCode: 500 }))
    const res = await subscribeToLoops('boom@example.com', 'homepage')
    expect(res).toEqual({ ok: false })
  })

  it('no API key configured → ok:false', async () => {
    delete process.env.LOOPS_API_KEY
    const res = await subscribeToLoops('nokey@example.com', 'homepage')
    expect(res).toEqual({ ok: false })
  })
})
