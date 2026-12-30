import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { FilterRow } from './FilterRow'

describe('FilterRow', () => {
  it('puts its two controls in the cells of one two-column grid', () => {
    render(
      <FilterRow>
        <input aria-label='one' />
        <input aria-label='two' />
      </FilterRow>
    )

    const grid = screen.getByLabelText('one').parentElement!

    expect(grid).toHaveClass('mantine-SimpleGrid-root')
    expect(screen.getByLabelText('two').parentElement).toBe(grid)
  })

  it('is two equal columns from sm up and stacks below, whatever the controls hold', () => {
    const source = readFileSync(
      'components/shared/primitives/FilterRow/FilterRow.tsx',
      'utf8'
    )

    // Mantine's SimpleGrid makes its columns `minmax(0, 1fr)`: equal, and a long
    // value cannot stretch one
    expect(source).toMatch(
      /<SimpleGrid[^>]*cols=\{\{\s*base:\s*1,\s*sm:\s*2\s*\}\}/
    )
    const css = readFileSync(
      'node_modules/@mantine/core/styles/SimpleGrid.css',
      'utf8'
    )

    expect(css).toMatch(/repeat\(var\(--sg-cols\), minmax\(0, 1fr\)\)/)
  })

  it('leaves every control without a width or growth rule of its own, in both indexes', () => {
    for (const file of [
      'components/modules/cookbook/CookbookIndex/CookbookIndex.tsx',
      'components/modules/portfolio/PortfolioIndex/PortfolioIndex.tsx'
    ]) {
      const source = readFileSync(file, 'utf8')

      expect(source.includes('<FilterRow>')).toBe(true)
      expect(source).not.toMatch(/\bmiw=|\bw=\{|\bmaw=|\bflex=|\bgrow\b/)
    }
  })
})
