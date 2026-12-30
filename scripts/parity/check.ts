import type { Observation } from './paths.ts'

export type FetchLike = (
  url: string,
  init: { redirect: 'manual'; signal: AbortSignal }
) => Promise<Response>

const timeoutMs = 15_000
const concurrency = 4

async function get(fetchFn: FetchLike, url: string) {
  const res = await fetchFn(url, {
    redirect: 'manual',
    signal: AbortSignal.timeout(timeoutMs)
  })
  const body = await res.arrayBuffer()
  return { res, size: body.byteLength }
}

export async function checkPath(
  base: string,
  path: string,
  fetchFn: FetchLike
): Promise<Observation> {
  try {
    const first = await get(fetchFn, new URL(path, base).href)
    const status = first.res.status
    if (status < 300 || status >= 400) {
      return { path, status, bodySize: first.size }
    }
    const location = first.res.headers.get('location')
    if (!location) return { path, status, bodySize: 0 }
    const target = new URL(location, new URL(path, base))
    if (target.origin !== new URL(base).origin) {
      return {
        path,
        status,
        bodySize: 0,
        error: `redirect to another host: ${target.origin}`
      }
    }
    const targetPath = target.pathname + target.search
    if (target.pathname === path) {
      return {
        path,
        status,
        target: targetPath,
        bodySize: 0,
        error: 'redirect loop'
      }
    }
    const second = await get(fetchFn, target.href)
    const next = second.res.headers.get('location')
    if (second.res.status >= 300 && second.res.status < 400 && next) {
      const again = new URL(next, target)
      if (again.pathname === path) {
        return {
          path,
          status,
          target: targetPath,
          targetStatus: second.res.status,
          bodySize: 0,
          error: 'redirect loop'
        }
      }
    }
    return {
      path,
      status,
      target: targetPath,
      targetStatus: second.res.status,
      bodySize: second.size
    }
  } catch (err) {
    const name = err instanceof Error ? err.name : ''
    const message = err instanceof Error ? err.message : String(err)
    return {
      path,
      bodySize: 0,
      error:
        name === 'TimeoutError'
          ? `timeout after ${timeoutMs} ms`
          : `network error: ${message}`
    }
  }
}

export async function checkAll(
  base: string,
  paths: string[],
  fetchFn: FetchLike
): Promise<Observation[]> {
  const results: Observation[] = Array.from({ length: paths.length })
  let next = 0
  async function worker() {
    while (next < paths.length) {
      const i = next++
      results[i] = await checkPath(base, paths[i]!, fetchFn)
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(concurrency, paths.length) }, worker)
  )
  return results
}
