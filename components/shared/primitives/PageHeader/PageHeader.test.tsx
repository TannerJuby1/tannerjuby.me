import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { theme } from '../../../../lib/theme/theme'
import { render, screen } from '../../../../test-utils/render'
import { PageHeader } from './PageHeader'

const sources = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)

    if (statSync(path).isDirectory()) return sources(path)
    return name.endsWith('.tsx') && !name.includes('.test.') ? [path] : []
  })

describe('PageHeader', () => {
  it('is the page h1 and its sub heading, in that order', () => {
    render(<PageHeader title='Portfolio' subtitle='Things I built.' />)

    const title = screen.getByRole('heading', { level: 1, name: 'Portfolio' })
    const subtitle = screen.getByText('Things I built.')

    expect(subtitle).toBeVisible()
    expect(
      title.compareDocumentPosition(subtitle) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
  })

  it('has no sub heading element when there is none, and can lead with a tile', () => {
    render(<PageHeader title='Subscribe' leading={<i data-testid='tile' />} />)

    expect(screen.getByTestId('tile')).toBeInTheDocument()
    expect(screen.getAllByRole('heading')).toHaveLength(1)
    expect(document.querySelectorAll('p')).toHaveLength(0)
  })

  it('takes its size from the theme, not from the page', () => {
    render(<PageHeader title='Cookbook' subtitle='Just the recipe.' />)

    // one h1 size for every page, defined once in the theme
    expect(theme.headings?.sizes?.h1?.fontSize).toBe('clamp(36px, 5vw, 60px)')
    const title = screen.getByRole('heading', { level: 1 })

    expect(title.style.getPropertyValue('--title-fz')).toBe(
      'var(--mantine-h1-font-size)'
    )
    // one sub heading size too
    expect(screen.getByText('Just the recipe.').style.fontSize).toBe(
      'var(--mantine-font-size-lg)'
    )
  })

  it('is the only way a page makes its h1: no other page file sets a title size, and the hero is the one display exception', () => {
    const files = [
      ...sources('components/modules'),
      ...sources('components/templates'),
      ...sources('app')
    ]
    const withH1 = files.filter((file) =>
      /order=\{1\}/.test(readFileSync(file, 'utf8'))
    )

    expect(withH1.toSorted()).toEqual(['components/modules/home/Hero/Hero.tsx'])
  })

  it('has every page container take its width from PageContainer, never its own size', () => {
    const files = [
      ...sources('components/modules'),
      ...sources('components/templates'),
      ...sources('app/(site)')
    ]
    const own = files.filter((file) =>
      /<Container[^>]*\bsize=/.test(readFileSync(file, 'utf8'))
    )

    expect(own).toEqual([])
  })

  it('has no eyebrow above the cookbook or portfolio headings: only title, sub heading, filters and results', () => {
    for (const file of [
      'app/(site)/cookbook/page.tsx',
      'app/(site)/portfolio/page.tsx'
    ]) {
      const source = readFileSync(file, 'utf8')

      expect(source).not.toMatch(/Juby Cookbook|tt='uppercase'/)
      expect(source).toContain('<PageHeader')
    }
  })
})
