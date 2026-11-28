// Eligibility window for the progress reminder. A draft is nudged only once it has been
// idle for at least MIN (so we don't email someone mid-session) and at most MAX (so we
// never email stale/abandoned-long-ago drafts — e.g. one last saved in June). Kept as a
// pure, testable unit; the cron derives its SQL bounds from progressWindow().
export const PROGRESS_MIN_AGE_MS = 2 * 60 * 60 * 1000 // 2 hours
export const PROGRESS_MAX_AGE_MS = 48 * 60 * 60 * 1000 // 48 hours — hard upper limit

export function progressWindow(nowMs: number): { after: string; before: string } {
  return {
    after: new Date(nowMs - PROGRESS_MAX_AGE_MS).toISOString(), // updated_at must be newer than this
    before: new Date(nowMs - PROGRESS_MIN_AGE_MS).toISOString(), // …and older than this
  }
}

/** True only when a draft's last-save age is within [MIN, MAX]. Never emails anything older than MAX. */
export function isDraftAgeEligible(updatedAtMs: number, nowMs: number): boolean {
  const age = nowMs - updatedAtMs
  return age >= PROGRESS_MIN_AGE_MS && age <= PROGRESS_MAX_AGE_MS
}
