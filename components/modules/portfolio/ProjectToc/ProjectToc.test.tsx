import { readFileSync } from 'node:fs'

import { act } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { render, screen, within } from '../../../../test-utils/render'
import { ProjectToc } from './ProjectToc'

const headings = [
  { id: 'the-problem', level: 1 as const, text: 'The problem' },
  { id: 'the-approach', level: 2 as const, text: 'The approach' },
  { id: 'the-outcome', level: 1 as const, text: 'The outcome' }
]

// The page body the table of contents watches: headings with the same ids.
function renderToc() {
  return render(
    <>
      <ProjectToc headings={headings} />
      <div id='project-body'>
        <h2 id='the-problem'>The problem</h2>
        <h3 id='the-approach'>The approach</h3>
        <h2 id='the-outcome'>The outcome</h2>
      </div>
    </>
  )
}

describe('ProjectToc', () => {
  it('is a navigation named "On this page" with one link per heading, in order', () => {
    renderToc()

    const nav = screen.getByRole('navigation', { name: 'On this page' })
    const links = within(nav).getAllByRole('link')

    expect(links.map((link) => link.textContent)).toEqual([
      'The problem',
      'The approach',
      'The outcome'
    ])
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '#the-problem',
      '#the-approach',
      '#the-outcome'
    ])
  })

  it('marks the heading being read as current, and follows the scroll', () => {
    // jsdom has no layout: place the headings by id, as a browser would
    const tops: Record<string, number> = {
      'the-problem': 90,
      'the-approach': 700,
      'the-outcome': 1400
    }
    const spy = vi
      .spyOn(Element.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: Element) {
        return { y: tops[this.id] ?? 0 } as DOMRect
      })

    renderToc()

    const current = () =>
      screen
        .getAllByRole('link')
        .filter((link) => link.getAttribute('aria-current') === 'location')
        .map((link) => link.textContent)

    expect(current()).toEqual(['The problem'])

    // scrolled down: the second heading is now near the top
    tops['the-problem'] = -600
    tops['the-approach'] = 95
    tops['the-outcome'] = 700
    act(() => {
      window.dispatchEvent(new Event('scroll'))
    })

    expect(current()).toEqual(['The approach'])
    spy.mockRestore()
  })

  it('is hidden below the md breakpoint, and sticks below the site header', () => {
    renderToc()

    expect(
      screen.getByRole('navigation', { name: 'On this page' })
    ).toHaveClass('mantine-visible-from-md')

    const scss = readFileSync(
      'components/modules/portfolio/ProjectToc/ProjectToc.module.scss',
      'utf8'
    )

    expect(scss).toMatch(/position:\s*sticky/)
    expect(scss).toMatch(/top:\s*calc\(var\(--site-header-height\)/)
    expect(scss).toMatch(/border-left:/)
  })

  describe('scroll spy offset', () => {
    afterEach(() =>
      document.documentElement.style.removeProperty('--site-header-height')
    )

    // two headings 4px apart; which one is "current" shows the offset in use
    const currentWith = () => {
      const spy = vi
        .spyOn(Element.prototype, 'getBoundingClientRect')
        .mockImplementation(function (this: Element) {
          return {
            y:
              { 'the-problem': 104, 'the-approach': 100, 'the-outcome': 900 }[
                this.id
              ] ?? 0
          } as DOMRect
        })

      renderToc()

      const current = screen
        .getAllByRole('link')
        .filter((link) => link.getAttribute('aria-current') === 'location')
        .map((link) => link.textContent)

      spy.mockRestore()
      return current
    }

    it('is the header height plus the gap, read from --site-header-height', () => {
      document.documentElement.style.setProperty('--site-header-height', '80px')

      // offset 80 + 24 = 104: the heading at 104 is the closest
      expect(currentWith()).toEqual(['The problem'])
    })

    it('falls back to the 76px header (offset 100) when the variable is missing', () => {
      expect(currentWith()).toEqual(['The approach'])
    })

    it('has no literal offset left in the component', () => {
      const source = readFileSync(
        'components/modules/portfolio/ProjectToc/ProjectToc.tsx',
        'utf8'
      )

      expect(source).toContain('--site-header-height')
      expect(source).not.toMatch(/offset:\s*\d+|spyOffset\s*=\s*\d+/)
    })
  })
})
