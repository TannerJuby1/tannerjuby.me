import { act } from '@testing-library/react'
import { useSyncExternalStore } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  render,
  screen,
  userEvent,
  within
} from '../../../../test-utils/render'
import { PortfolioIndex } from './PortfolioIndex'

// The only mock is the router boundary: a tiny in-memory address bar, so what
// the component writes to the URL is what it reads back (as Back/Forward do).
const bar = vi.hoisted(() => {
  const listeners = new Set<() => void>()
  const state = { search: '', history: [] as string[] }

  return {
    state,
    listeners,
    go(url: string, mode: 'push' | 'replace') {
      state.search = url.includes('?') ? url.slice(url.indexOf('?') + 1) : ''
      if (mode === 'push') state.history.push(url)
      listeners.forEach((listener) => listener())
    }
  }
})

vi.mock('next/navigation', () => ({
  usePathname: () => '/portfolio',
  useRouter: () => ({
    push: (url: string) => bar.go(url, 'push'),
    replace: (url: string) => bar.go(url, 'replace')
  }),
  useSearchParams: () => {
    const search = useSyncExternalStore(
      (listener) => {
        bar.listeners.add(listener)
        return () => bar.listeners.delete(listener)
      },
      () => bar.state.search
    )
    return new URLSearchParams(search)
  }
}))

const item = (
  slug: string,
  title: string,
  overrides: Partial<{
    types: string[]
    tags: string[]
    timeline: string
    project: string
    summary: string
  }> = {}
) => ({
  id: slug,
  slug,
  title,
  types: ['My Projects'],
  tags: [],
  timeline: '',
  project: '',
  summary: '',
  ...overrides
})

const items = [
  item('atomic-components', 'Atomic Components', {
    tags: ['React', 'Storybook']
  }),
  item('asu-analytics-portal', 'ASU Analytics Portal', {
    tags: ['React', 'Vite'],
    summary: 'Dashboards for advisors.'
  }),
  item('burnout', 'Burnout', {
    types: ['Interesting Reads'],
    tags: ['Architecture']
  })
]

const cardTitles = () =>
  screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)

beforeEach(() => {
  bar.state.search = ''
  bar.state.history = []
})

describe('PortfolioIndex', () => {
  it('lists every project with a count and labelled controls', () => {
    render(<PortfolioIndex items={items} />)

    expect(cardTitles()).toEqual([
      'Atomic Components',
      'ASU Analytics Portal',
      'Burnout'
    ])
    expect(screen.getByRole('status')).toHaveTextContent('3 of 3 projects')
    expect(
      screen.getByRole('searchbox', { name: 'Search projects' })
    ).toBeVisible()
    // the type chips are one named group, not loose checkboxes
    const typeGroup = screen.getByRole('group', { name: 'Filter by type' })
    expect(
      within(typeGroup).getByRole('checkbox', { name: 'My Projects' })
    ).not.toBeChecked()
    expect(
      within(typeGroup).getByRole('checkbox', { name: 'Interesting Reads' })
    ).not.toBeChecked()
    expect(screen.getByRole('combobox', { name: 'Tags' })).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'Clear filters' })
    ).not.toBeInTheDocument()
  })

  it('narrows as you type, case-insensitively, and writes q to the URL', async () => {
    const user = userEvent.setup()
    render(<PortfolioIndex items={items} />)

    await user.type(
      screen.getByRole('searchbox', { name: 'Search projects' }),
      'ADVISORS'
    )

    expect(cardTitles()).toEqual(['ASU Analytics Portal'])
    expect(screen.getByRole('status')).toHaveTextContent('1 of 3 projects')
    expect(bar.state.search).toBe('q=ADVISORS')
  })

  it('filters by type from the chips and writes type to the URL', async () => {
    const user = userEvent.setup()
    render(<PortfolioIndex items={items} />)

    await user.click(
      screen.getByRole('checkbox', { name: 'Interesting Reads' })
    )

    expect(cardTitles()).toEqual(['Burnout'])
    expect(bar.state.search).toBe('type=Interesting+Reads')

    await user.click(screen.getByRole('checkbox', { name: 'My Projects' }))

    expect(cardTitles()).toHaveLength(3)
  })

  it('filters by tag, all selected tags must match, and offers counts', async () => {
    const user = userEvent.setup()
    render(<PortfolioIndex items={items} />)

    await user.click(screen.getByRole('combobox', { name: 'Tags' }))
    const list = screen.getByRole('listbox')
    expect(
      within(list).getByRole('option', { name: 'React (2)' })
    ).toBeVisible()
    await user.click(within(list).getByRole('option', { name: 'React (2)' }))

    expect(cardTitles()).toEqual(['Atomic Components', 'ASU Analytics Portal'])

    await user.click(screen.getByRole('option', { name: 'Vite (1)' }))

    expect(cardTitles()).toEqual(['ASU Analytics Portal'])
    expect(bar.state.search).toBe('tag=React&tag=Vite')
  })

  it('reads the filters from the URL on load, ignoring values that are not in the data', () => {
    bar.state.search = 'q=react&type=Bogus&tag=React&tag=Nope'
    render(<PortfolioIndex items={items} />)

    expect(
      screen.getByRole('searchbox', { name: 'Search projects' })
    ).toHaveValue('react')
    expect(cardTitles()).toEqual(['Atomic Components', 'ASU Analytics Portal'])
    expect(screen.getByRole('status')).toHaveTextContent('2 of 3 projects')
  })

  it('follows the URL when it changes under it, as Back and Forward do', async () => {
    const user = userEvent.setup()
    render(<PortfolioIndex items={items} />)

    await user.click(
      screen.getByRole('checkbox', { name: 'Interesting Reads' })
    )
    expect(cardTitles()).toEqual(['Burnout'])

    // what the browser does on Back: the URL changes without this component acting
    act(() => bar.go('/portfolio?q=atomic', 'replace'))

    expect(cardTitles()).toEqual(['Atomic Components'])
    expect(
      screen.getByRole('searchbox', { name: 'Search projects' })
    ).toHaveValue('atomic')
    expect(
      screen.getByRole('checkbox', { name: 'Interesting Reads' })
    ).not.toBeChecked()
  })

  it('shows an empty state with a single clear button that restores everything', async () => {
    const user = userEvent.setup()
    render(<PortfolioIndex items={items} />)

    await user.type(
      screen.getByRole('searchbox', { name: 'Search projects' }),
      'zzzz'
    )

    expect(screen.getByText('Nothing matches.')).toBeVisible()
    expect(screen.getByRole('status')).toHaveTextContent('0 of 3 projects')
    expect(screen.queryAllByRole('heading', { level: 3 })).toHaveLength(0)

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(cardTitles()).toHaveLength(3)
    expect(
      screen.getByRole('searchbox', { name: 'Search projects' })
    ).toHaveValue('')
    expect(bar.state.search).toBe('')
    expect(screen.queryByText('Nothing matches.')).not.toBeInTheDocument()
  })

  it('clears every filter at once from the control row', async () => {
    const user = userEvent.setup()
    render(<PortfolioIndex items={items} />)

    await user.click(screen.getByRole('checkbox', { name: 'My Projects' }))
    await user.type(
      screen.getByRole('searchbox', { name: 'Search projects' }),
      'react'
    )
    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(cardTitles()).toHaveLength(3)
    expect(
      screen.getByRole('checkbox', { name: 'My Projects' })
    ).not.toBeChecked()
    expect(bar.state.search).toBe('')
  })

  it('says so when there are no projects at all', () => {
    render(<PortfolioIndex items={[]} />)

    expect(screen.getByRole('status')).toHaveTextContent('0 of 0 projects')
    expect(screen.getByText('No projects yet.')).toBeVisible()
  })

  it('shows the count and the clear button in orange once a filter is active', async () => {
    const user = userEvent.setup()
    render(<PortfolioIndex items={items} />)

    expect(screen.getByRole('status').style.color).toBe(
      'var(--mantine-color-dimmed)'
    )

    await user.click(screen.getByRole('checkbox', { name: 'My Projects' }))

    expect(screen.getByRole('status').style.color).toBe(
      'var(--mantine-color-ember-text)'
    )
    expect(
      screen
        .getByRole('button', { name: 'Clear filters' })
        .style.getPropertyValue('--button-color')
    ).toBe('var(--mantine-color-ember-outline)')
  })

  it('keeps the search box and the tags picker in the same two grid cells after picking tags', async () => {
    const user = userEvent.setup()
    render(<PortfolioIndex items={items} />)

    const cell = (role: 'combobox' | 'searchbox', name: string) =>
      screen.getByRole(role, { name }).closest('.mantine-SimpleGrid-root > *')!
    const grid = () => cell('combobox', 'Tags').parentElement!
    // the cells are the two labelled controls; Mantine also puts a style element, the
    // picker's (hidden) dropdown and its form input in the grid, none of them in the layout
    const cells = () =>
      [...grid().children].filter((c) =>
        c.classList.contains('mantine-InputWrapper-root')
      )

    expect(grid()).toBe(cell('searchbox', 'Search projects').parentElement)
    expect(cells()).toHaveLength(2)
    const before = cells()

    await user.click(screen.getByRole('combobox', { name: 'Tags' }))
    await user.click(screen.getByRole('option', { name: 'React (2)' }))
    await user.click(screen.getByRole('option', { name: 'Vite (1)' }))

    expect(cells()).toHaveLength(2)
    // the very same two cells, in the same order
    expect(before.every((node, i) => cells()[i] === node)).toBe(true)
  })
})
