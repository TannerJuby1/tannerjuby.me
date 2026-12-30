'use client'

import { useEffect } from 'react'

export default function ErrorBoundary({
  error,
  reset
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main style={{ padding: '4rem 1.5rem', fontFamily: 'sans-serif' }}>
      <h1>Something went wrong</h1>
      <p>The page could not be loaded.</p>
      <button onClick={reset}>Try again</button>
    </main>
  )
}
