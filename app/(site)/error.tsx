'use client' // Error boundaries must be Client Components

import { useEffect } from 'react'

import { SiteError } from '@/components/templates/SiteError'

export default function SiteErrorBoundary({
  error,
  retry
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return <SiteError retry={retry} />
}
