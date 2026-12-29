import { MantineProvider } from '@mantine/core'
import { render as testingLibraryRender } from '@testing-library/react'
import type { ReactElement } from 'react'

import { theme } from '../lib/theme/theme'

export function render(ui: ReactElement) {
  return testingLibraryRender(ui, {
    wrapper: ({ children }) => (
      <MantineProvider theme={theme} env='test'>
        {children}
      </MantineProvider>
    )
  })
}

export { screen, within } from '@testing-library/react'
export { default as userEvent } from '@testing-library/user-event'
