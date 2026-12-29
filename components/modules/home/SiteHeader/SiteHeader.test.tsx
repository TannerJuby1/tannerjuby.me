import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  render,
  screen,
  userEvent,
  within
} from '../../../../test-utils/render'
import { SiteHeader } from './SiteHeader'

const navigation = vi.hoisted(() => ({ pathname: '/' }))

vi.mock('next/navigation', () => ({ usePathname: () => navigation.pathname }))

describe('SiteHeader', () => {
  beforeEach(() => {
    navigation.pathname = '/'
  })

  it('links the badge home and the three sections', () => {
    render(<SiteHeader />)

    expect(screen.getByRole('link', { name: /tanner/i })).toHaveAttribute(
      'href',
      '/'
    )

    const nav = screen.getByRole('navigation', { name: 'Main' })

    expect(
      within(nav).getByRole('link', { name: 'Portfolio' })
    ).toHaveAttribute('href', '/portfolio')
    expect(within(nav).getByRole('link', { name: 'Cookbook' })).toHaveAttribute(
      'href',
      '/cookbook'
    )
    expect(within(nav).getByRole('link', { name: 'Resume' })).toHaveAttribute(
      'href',
      '/resume'
    )
  })

  it('marks the current section as the current page', () => {
    navigation.pathname = '/cookbook'
    render(<SiteHeader />)

    const nav = screen.getByRole('navigation', { name: 'Main' })

    expect(within(nav).getByRole('link', { name: 'Cookbook' })).toHaveAttribute(
      'aria-current',
      'page'
    )
    expect(
      within(nav).getByRole('link', { name: 'Resume' })
    ).not.toHaveAttribute('aria-current')
  })

  it('opens the mobile menu with the same links from the menu button', async () => {
    render(<SiteHeader />)

    // jsdom applies the burger's desktop-only `display: none` rule, which empties its role name; the label still finds it
    await userEvent.click(screen.getByLabelText('Open menu'))

    const dialog = await screen.findByRole('dialog')

    expect(
      within(dialog).getByRole('link', { name: 'Resume' })
    ).toHaveAttribute('href', '/resume')
  })
})
