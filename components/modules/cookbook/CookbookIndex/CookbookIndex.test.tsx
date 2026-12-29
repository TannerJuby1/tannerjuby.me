import { act } from '@testing-library/react'
import { useSyncExternalStore } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  render,
  screen,
  userEvent,
  within
} from '../../../../test-utils/render'
import { CookbookIndex } from './CookbookIndex'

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
  usePathname: () => '/cookbook',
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
    tags: string[]
    overview: string
    searchText: string
  }> = {}
) => ({
  id: slug,
  slug,
  title,
  overview: '',
  tags: [] as string[],
  searchText: title,
  ...overrides
})

const items = [
  item('jalapeno-popper-meatballs', 'Jalapeño Popper Meatballs', {
    tags: ['Dinner', 'Beef'],
    searchText: 'Jalapeño Popper Meatballs\nDinner\nBeef\nCream cheese'
  }),
  item('sourdough-bread', 'Sourdough Bread', {
    tags: ['Baking', 'Sourdough'],
    searchText: 'Sourdough Bread\nBaking\nSourdough\nBread flour'
  }),
  item('chicken-pasta', 'Chicken Pasta', {
    tags: ['Dinner', 'Chicken'],
    searchText: 'Chicken Pasta\nDinner\nChicken\nHeavy cream'
  })
]

const cardTitles = () =>
  screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)

beforeEach(() => {
  bar.state.search = ''
  bar.state.history = []
})

describe('CookbookIndex', () => {
  it('lists every recipe with a count, a search box and labelled tag chips with counts', () => {
    render(<CookbookIndex items={items} />)

    expect(cardTitles()).toEqual([
      'Jalapeño Popper Meatballs',
      'Sourdough Bread',
      'Chicken Pasta'
    ])
    expect(screen.getByRole('status')).toHaveTextContent('3 of 3 recipes')
    expect(
      screen.getByRole('searchbox', { name: 'Search recipes' })
    ).toBeVisible()

    const group = screen.getByRole('group', { name: 'Filter by tag' })
    expect(
      within(group).getAllByRole('checkbox', { checked: false })
    ).toHaveLength(5)
    // most used first, then by name
    expect(
      within(group)
        .getAllByRole('checkbox')
        .map((c) => (c as HTMLInputElement).labels?.[0]?.textContent)
    ).toEqual([
      'Dinner (2)',
      'Baking (1)',
      'Beef (1)',
      'Chicken (1)',
      'Sourdough (1)'
    ])
    expect(
      screen.queryByRole('button', { name: 'Clear filters' })
    ).not.toBeInTheDocument()
  })

  it('finds a recipe by an accent-free word and writes q to the URL', async () => {
    const user = userEvent.setup()
    render(<CookbookIndex items={items} />)

    await user.type(
      screen.getByRole('searchbox', { name: 'Search recipes' }),
      'jalapeno'
    )

    expect(cardTitles()).toEqual(['Jalapeño Popper Meatballs'])
    expect(screen.getByRole('status')).toHaveTextContent('1 of 3 recipes')
    expect(bar.state.search).toBe('q=jalapeno')
  })

  it('finds a recipe by a word that is only in its ingredients', async () => {
    const user = userEvent.setup()
    render(<CookbookIndex items={items} />)

    await user.type(
      screen.getByRole('searchbox', { name: 'Search recipes' }),
      'heavy cream'
    )

    expect(cardTitles()).toEqual(['Chicken Pasta'])
  })

  it('narrows with two tags and writes repeated tag to the URL', async () => {
    const user = userEvent.setup()
    render(<CookbookIndex items={items} />)

    await user.click(screen.getByRole('checkbox', { name: 'Dinner (2)' }))
    expect(cardTitles()).toEqual(['Jalapeño Popper Meatballs', 'Chicken Pasta'])

    await user.click(screen.getByRole('checkbox', { name: 'Beef (1)' }))

    expect(cardTitles()).toEqual(['Jalapeño Popper Meatballs'])
    expect(bar.state.search).toBe('tag=Dinner&tag=Beef')
    expect(screen.getByRole('checkbox', { name: 'Dinner (2)' })).toBeChecked()
  })

  it('reads the filters from the URL on load, ignoring tags that are not in the data', () => {
    bar.state.search = 'q=cream&tag=Dinner&tag=Nope'
    render(<CookbookIndex items={items} />)

    expect(
      screen.getByRole('searchbox', { name: 'Search recipes' })
    ).toHaveValue('cream')
    expect(cardTitles()).toEqual(['Jalapeño Popper Meatballs', 'Chicken Pasta'])
    expect(screen.getByRole('checkbox', { name: 'Dinner (2)' })).toBeChecked()
  })

  it('follows the URL when it changes under it, as Back and Forward do', async () => {
    const user = userEvent.setup()
    render(<CookbookIndex items={items} />)

    await user.click(screen.getByRole('checkbox', { name: 'Baking (1)' }))
    expect(cardTitles()).toEqual(['Sourdough Bread'])

    act(() => bar.go('/cookbook?q=chicken', 'replace'))

    expect(cardTitles()).toEqual(['Chicken Pasta'])
    expect(
      screen.getByRole('searchbox', { name: 'Search recipes' })
    ).toHaveValue('chicken')
    expect(
      screen.getByRole('checkbox', { name: 'Baking (1)' })
    ).not.toBeChecked()
  })

  it('shows an empty state with a clear button that restores everything', async () => {
    const user = userEvent.setup()
    render(<CookbookIndex items={items} />)

    await user.type(
      screen.getByRole('searchbox', { name: 'Search recipes' }),
      'zzzz'
    )

    expect(screen.getByText('Nothing matches.')).toBeVisible()
    expect(screen.getByRole('status')).toHaveTextContent('0 of 3 recipes')
    expect(screen.queryAllByRole('heading', { level: 3 })).toHaveLength(0)

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(cardTitles()).toHaveLength(3)
    expect(
      screen.getByRole('searchbox', { name: 'Search recipes' })
    ).toHaveValue('')
    expect(bar.state.search).toBe('')
  })

  it('clears search and tags together from the control row', async () => {
    const user = userEvent.setup()
    render(<CookbookIndex items={items} />)

    await user.click(screen.getByRole('checkbox', { name: 'Dinner (2)' }))
    await user.type(
      screen.getByRole('searchbox', { name: 'Search recipes' }),
      'pasta'
    )
    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(cardTitles()).toHaveLength(3)
    expect(
      screen.getByRole('checkbox', { name: 'Dinner (2)' })
    ).not.toBeChecked()
    expect(bar.state.search).toBe('')
  })

  it('says so when there are no recipes at all', () => {
    render(<CookbookIndex items={[]} />)

    expect(screen.getByRole('status')).toHaveTextContent('0 of 0 recipes')
    expect(screen.getByText('No recipes yet.')).toBeVisible()
  })
})
