'use client'

import { ActionIcon, useMantineColorScheme } from '@mantine/core'

export function ThemeToggle() {
  const { toggleColorScheme } = useMantineColorScheme()

  return (
    <ActionIcon
      variant='default'
      size='lg'
      radius='xl'
      // A fixed label: the server cannot know the stored scheme, so nothing in
      // the first render may depend on it (a hydration mismatch otherwise).
      aria-label='Toggle color theme'
      onClick={toggleColorScheme}
    >
      {/* Mantine ships no icon set and this project has no icon library, so the
          icon is drawn here; a text glyph sat off-centre in the button. */}
      <svg
        width={18}
        height={18}
        viewBox='0 0 24 24'
        fill='none'
        stroke='currentColor'
        strokeWidth={2}
        aria-hidden='true'
      >
        <circle cx={12} cy={12} r={9} />
        <path d='M12 3a9 9 0 0 1 0 18z' fill='currentColor' />
      </svg>
    </ActionIcon>
  )
}
