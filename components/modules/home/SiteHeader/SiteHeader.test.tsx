import { readFileSync } from 'node:fs'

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

  it('lists the sections in the order Resume, Portfolio, Cookbook', async () => {
    render(<SiteHeader />)

    const nav = screen.getByRole('navigation', { name: 'Main' })

    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.textContent)
    ).toEqual(['Resume', 'Portfolio', 'Cookbook'])

    await userEvent.click(screen.getByLabelText('Open menu'))

    const dialog = await screen.findByRole('dialog')

    expect(
      within(dialog)
        .getAllByRole('link')
        .map((link) => link.textContent)
    ).toEqual(['Resume', 'Portfolio', 'Cookbook'])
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

  // jsdom cannot compute CSS, so the header's stylesheet is read as text.
  it('stays at the top above the content, with a page-coloured background that fades out below it', () => {
    render(<SiteHeader />)

    expect(screen.getByRole('banner')).toHaveClass('header')

    const scss = readFileSync(
      'components/modules/home/SiteHeader/SiteHeader.module.scss',
      'utf8'
    )
    const rule = (selector: string) =>
      scss.match(new RegExp(`${selector}\\s*\\{([^}]*)\\}`))?.[1] ?? ''
    const header = rule('.header')
    const fade = rule('.header::after')

    expect(header).toMatch(/position:\s*sticky/)
    expect(header).toMatch(/top:\s*0/)
    expect(header).toMatch(/background:\s*var\(--mantine-color-body\)/)
    // above the page content, below Mantine's drawer and modals (200)
    expect(Number(header.match(/z-index:\s*(\d+)/)?.[1])).toBeGreaterThan(20)
    expect(Number(header.match(/z-index:\s*(\d+)/)?.[1])).toBeLessThan(200)
    // the fade: a gradient from the page colour into transparent, just below the
    // header, that never blocks a click
    expect(fade).toMatch(/inset:\s*100%\s+0\s+auto/)
    expect(fade).toMatch(
      /linear-gradient\(\s*var\(--mantine-color-body\),\s*transparent\s*\)/
    )
    expect(fade).toMatch(/pointer-events:\s*none/)
    expect(Number(fade.match(/height:\s*(\d+)px/)?.[1])).toBeGreaterThanOrEqual(
      24
    )
    expect(Number(fade.match(/height:\s*(\d+)px/)?.[1])).toBeLessThanOrEqual(32)
    // one source for the header's height
    expect(
      readFileSync('components/modules/home/SiteHeader/SiteHeader.tsx', 'utf8')
    ).toContain('var(--site-header-height')
  })
})
