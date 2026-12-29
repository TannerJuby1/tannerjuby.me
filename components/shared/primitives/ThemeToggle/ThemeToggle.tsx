'use client'

import {
  ActionIcon,
  useComputedColorScheme,
  useMantineColorScheme
} from '@mantine/core'

export function ThemeToggle() {
  const { setColorScheme } = useMantineColorScheme()
  const scheme = useComputedColorScheme('dark', {
    getInitialValueInEffect: true
  })
  const next = scheme === 'dark' ? 'light' : 'dark'

  return (
    <ActionIcon
      variant='default'
      size='lg'
      radius='xl'
      aria-label={`Switch to ${next} theme`}
      onClick={() => setColorScheme(next)}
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
