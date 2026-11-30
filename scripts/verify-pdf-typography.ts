/**
 * scripts/verify-pdf-typography.ts
 * DB-FREE typography verifier. Renders rich test profiles to PDF using renderWillText()
 * (hardcoded clause templates, no Supabase) → renderWillPdf(), so PDF layout can be
 * checked without network access. renderWillText emits the same structure renderWillPdf
 * lays out: numbered headings, **sub-headings**, (a)-(e) lists, and paragraphs.
 *
 *   npx tsx scripts/verify-pdf-typography.ts            # all profiles
 *   npx tsx scripts/verify-pdf-typography.ts 3          # one profile
 *
 * Output: scripts/will-pdfs/verify-<label>.pdf
 */
import { writeFileSync, mkdirSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { profiles } from './generate-will-pdfs'
import { renderWillText } from '../app/will/new/_render'
import { renderWillPdf } from '../src/lib/pdf/renderWillPdf'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT_DIR = resolve(__dirname, 'will-pdfs')
mkdirSync(OUT_DIR, { recursive: true })

const pick = process.argv.slice(2)
const selected = pick.length
  ? profiles.filter((_, i) => pick.includes(String(i + 1)))
  : profiles

async function main() {
  for (const p of selected) {
    const documentText = renderWillText(p.formData)
    const state = p.formData.personalDetails.state || undefined
    const bytes = await renderWillPdf(documentText, { testatorName: p.name, state })
    const out = `${OUT_DIR}/verify-${p.label}.pdf`
    writeFileSync(out, Buffer.from(bytes as ArrayBuffer))
    console.log(`→ ${out}  (${(bytes.byteLength / 1024).toFixed(0)} KB)`)
  }
}

main().catch((e) => { console.error(e); process.exit(1) })
