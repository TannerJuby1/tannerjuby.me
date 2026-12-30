import { checkAll } from './check.ts'
import { classify, loadPaths } from './paths.ts'

export function parseBase(input: string): string {
  let url: URL
  try {
    url = new URL(input)
  } catch {
    throw new Error(`Not a URL: ${input}`)
  }
  if (url.username || url.password)
    throw new Error('Base URL must not hold credentials')
  const ok =
    url.protocol === 'https:' ||
    (url.protocol === 'http:' && url.hostname === 'localhost')
  if (!ok) throw new Error('Base URL must be https: or http://localhost')
  return url.origin
}

async function main() {
  const input = process.argv[2] ?? ''
  let base: string
  try {
    base = parseBase(input)
  } catch (err) {
    console.error(`${(err as Error).message}\nUsage: pnpm parity <base-url>`)
    process.exit(1)
  }
  const paths = await loadPaths()
  const results = await checkAll(base, paths, fetch)
  let failures = 0
  for (const obs of results) {
    const { pass, reason } = classify(obs)
    if (!pass) failures++
    const arrow = obs.target
      ? ` -> ${obs.target} (${obs.targetStatus ?? '?'})`
      : ''
    console.log(
      `${pass ? 'PASS' : 'FAIL'} ${obs.status ?? '---'} ${obs.path}${arrow}${pass ? '' : ` [${reason}]`}`
    )
  }
  console.log(
    `${results.length - failures} passed, ${failures} failed of ${results.length}`
  )
  process.exit(failures ? 1 : 0)
}

if (import.meta.main) await main()
