// Usage: node --experimental-strip-types scripts/content-migration/build-resume-plan.ts <dir>
import { readFileSync, writeFileSync } from 'node:fs'

import { parseResume } from './resume.ts'

const dir = process.argv[2]
if (!dir) throw new Error('Pass the data directory')

const { text } = JSON.parse(readFileSync(`${dir}/raw-resume.json`, 'utf8')) as {
  text: string
}
const resume = parseResume(text)

writeFileSync(`${dir}/plan-resume.json`, JSON.stringify(resume))
console.log(
  `${resume.entries.length} entries, ${resume.skills.length} skill groups, summary ${resume.summary.length} chars`
)
