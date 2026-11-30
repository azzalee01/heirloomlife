/**
 * scripts/render-will.ts
 * Renders a REAL saved Will (by id) to a PDF using the production code path
 * (loadWillFormData → assembleWillDocument → renderWillPdf). Used to visually
 * verify PDF typography changes against the actual test Will.
 *
 * Usage (env must be loaded first — see the npm-less invocation in the PR notes):
 *   set -a && source .env.local && set +a && npx tsx scripts/render-will.ts <willId> <userId>
 *
 * Output: scripts/will-pdfs/<willId>.pdf + <willId>.txt
 */
import { writeFileSync, mkdirSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { supabaseAdmin } from '../src/lib/supabase-server'
import { loadWillFormData } from '../app/will/new/_data'
import { assembleWillDocument } from '../app/will/new/_assembly'
import { renderWillPdf } from '../src/lib/pdf/renderWillPdf'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT_DIR = resolve(__dirname, 'will-pdfs')
mkdirSync(OUT_DIR, { recursive: true })

const willId = process.argv[2]
const userId = process.argv[3]
if (!willId || !userId) {
  console.error('Usage: tsx scripts/render-will.ts <willId> <userId>')
  process.exit(1)
}

async function main() {
  const { formData } = await loadWillFormData(supabaseAdmin, userId, willId)
  const pd = formData.personalDetails
  const testatorName = [pd.firstName, pd.middleName, pd.lastName].filter(Boolean).join(' ') || 'Testator'
  const state = pd.state || undefined

  const documentText = await assembleWillDocument(formData)
  writeFileSync(`${OUT_DIR}/${willId}.txt`, documentText)

  const bytes = await renderWillPdf(documentText, { testatorName, state })
  const pdfPath = `${OUT_DIR}/${willId}.pdf`
  writeFileSync(pdfPath, Buffer.from(bytes as ArrayBuffer))
  console.log(`→ ${pdfPath}  (${(bytes.byteLength / 1024).toFixed(0)} KB, state=${state ?? 'n/a'}, testator=${testatorName})`)
}

main().catch((e) => { console.error(e); process.exit(1) })
