-- ⚠️ NOT YET APPLIED — pending solicitor sign-off on the exact clause wording.
-- Apply to Sydney (copbetdvhkreyzvywmmr) ONLY after sign-off, and BEFORE merging the PR, so the
-- PDF (clause_versions) and the web preview (_render.ts, updated in the same PR) stay in step.
--
-- Part 4 — Pet care (PET-01): make the care fund an express pecuniary legacy paid before the
-- residue, subject to the survivorship rule, keeping the fall-into-residue fallback when the
-- carer does not accept custody. Switches "{{pet_description}} ({{pet_name}})" to a single
-- {{pet_label}} var so an unnamed pet does not render empty parentheses, and so the species is
-- capitalisation-normalised in code (_assembly.ts / _types.normalizePetDescription). Only the
-- 'nsw' PET-01 row exists today. The transfer MECHANICS (request vs direct) are intentionally
-- left unchanged and remain flagged for review.
update public.clause_versions cv
set clause_text =
  'I request (but do not legally require) that {{pet_guardian_name}} take ownership and ongoing care of my {{pet_label}} following my death.' || E'\n\n' ||
  'I direct my Executor to transfer custody of my pet to {{pet_guardian_name}} as soon as practicable after my death. If {{pet_guardian_name}} is unwilling or unable to accept custody, my Executor shall make arrangements for my pet to be placed with a suitable person or reputable animal rescue organisation.' || E'\n\n' ||
  'I give the sum of ${{pet_care_amount}} to {{pet_guardian_name}} as a pecuniary legacy, to be paid out of my estate before the residue and to assist with the ongoing cost of caring for my pet. This legacy is subject to the survivorship provisions of this Will, and if {{pet_guardian_name}} does not accept custody of my pet, this legacy shall fail and the sum shall form part of the residue of my estate.'
from public.clauses c
where cv.clause_id = c.id
  and c.clause_code = 'PET-01'
  and cv.status = 'production';

-- Part 5 — Vesting age (MIN-01): state the number once and introduce the defined term,
-- '... under the age of N years (the "vesting age") ...'. The subsections already use
-- "the vesting age". Surgical insert so both the 'nsw' and 'generic' variants (which differ in
-- their intestacy wording) are updated without restating their full text. The DEFN-01 gloss is
-- left unchanged — it already reads consistently with the inline definition.
update public.clause_versions cv
set clause_text = replace(
  cv.clause_text,
  'under the age of {{vesting_age}} years at the date',
  'under the age of {{vesting_age}} years (the "vesting age") at the date'
)
from public.clauses c
where cv.clause_id = c.id
  and c.clause_code = 'MIN-01'
  and cv.status = 'production'
  and cv.clause_text like '%under the age of {{vesting_age}} years at the date%';
