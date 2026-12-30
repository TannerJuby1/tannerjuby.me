import { Anchor, Code, Text } from '@mantine/core'
import type { ReactNode } from 'react'

import type { RichRun } from '../../../../lib/notion/blocks'

type RichTextProps = {
  runs: RichRun[]
}

function Run({ run }: { run: RichRun }) {
  const content: ReactNode = run.code ? <Code>{run.text}</Code> : run.text
  const textDecoration = [
    run.underline && 'underline',
    run.strikethrough && 'line-through'
  ]
    .filter(Boolean)
    .join(' ')
  const format = {
    fw: run.bold ? 700 : undefined,
    fs: run.italic ? ('italic' as const) : undefined,
    td: textDecoration || undefined
  }

  if (run.href) {
    // Links come from the CMS and may point anywhere, so they open in a new tab
    // without handing over the opener.
    return (
      <Anchor
        href={run.href}
        target='_blank'
        rel='noopener noreferrer'
        c='cyan'
        inherit
        {...format}
      >
        {content}
      </Anchor>
    )
  }

  if (format.fw || format.fs || format.td) {
    return (
      <Text span inherit {...format}>
        {content}
      </Text>
    )
  }

  return content
}

export function RichText({ runs }: RichTextProps) {
  return (
    <>
      {runs.map((run, index) => (
        <Run key={index} run={run} />
      ))}
    </>
  )
}
