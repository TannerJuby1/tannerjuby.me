import { readFile } from 'node:fs/promises'

const files = ['docs/baseline/paths.txt', 'docs/baseline/paths-extra.txt']

export type Observation = {
  path: string
  status?: number
  target?: string
  targetStatus?: number
  bodySize: number
  error?: string
}

export type Verdict = { pass: boolean; reason: string }

export function mergePaths(texts: string[]): string[] {
  const paths = new Set<string>()
  for (const text of texts) {
    for (const line of text.split('\n')) {
      const path = line.trim()
      if (!path) continue
      if (!path.startsWith('/'))
        throw new Error(`Path must start with /: ${path}`)
      paths.add(path)
    }
  }
  return [...paths]
}

export async function loadPaths(): Promise<string[]> {
  const texts = await Promise.all(
    files.map((file) =>
      readFile(new URL(`../../${file}`, import.meta.url), 'utf8')
    )
  )
  return mergePaths(texts)
}

export function classify(
  obs: Pick<
    Observation,
    'status' | 'target' | 'targetStatus' | 'bodySize' | 'error'
  >
): Verdict {
  const fail = (reason: string): Verdict => ({ pass: false, reason })
  if (obs.error) return fail(obs.error)
  if (obs.bodySize === 0) return fail('empty body')
  if (obs.status === 200) return { pass: true, reason: 'ok' }
  if (obs.status === 301 || obs.status === 308) {
    if (!obs.target) return fail('redirect without a target')
    if (obs.targetStatus === 200)
      return { pass: true, reason: 'permanent redirect' }
    return fail(`redirect target answered ${obs.targetStatus}`)
  }
  return fail(`status ${obs.status}`)
}
