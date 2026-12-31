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
    types: string[]
    tags: string[]
    overview: string
    searchText: string
    author: string
  }> = {}
) => ({
  id: slug,
  slug,
  title,
  overview: '',
  types: [] as string[],
  tags: [] as string[],
  author: '',
  searchText: title,
  ...overrides
})

const items = [
  item('jalapeno-popper-meatballs', 'Jalapeño Popper Meatballs', {
    types: ['Dinner'],
    tags: ['Beef'],
    author: 'Tanner Juby',
    searchText: 'Jalapeño Popper Meatballs\nDinner\nBeef\nCream cheese'
  }),
  item('sourdough-bread', 'Sourdough Bread', {
    types: ['Bread', 'Breakfast'],
    tags: ['Baking', 'Sourdough'],
    author: 'Tracie Juby',
    searchText:
      'Sourdough Bread\nBread\nBreakfast\nBaking\nSourdough\nBread flour'
  }),
  item('chicken-pasta', 'Chicken Pasta', {
    types: ['Dinner'],
    tags: ['Chicken', 'Pasta'],
    author: 'Tanner Juby',
    searchText: 'Chicken Pasta\nDinner\nChicken\nPasta\nHeavy cream'
  })
]

const cardTitles = () =>
  screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)

beforeEach(() => {
  bar.state.search = ''
  bar.state.history = []
})

const pickTag = async (
  user: ReturnType<typeof userEvent.setup>,
  name: string
) => {
  await user.click(screen.getByRole('combobox', { name: 'Tags' }))
  await user.click(screen.getByRole('option', { name }))
}

const pickAuthor = async (
  user: ReturnType<typeof userEvent.setup>,
  name: string
) => {
  await user.click(screen.getByRole('combobox', { name: 'Author' }))
  await user.click(screen.getByRole('option', { name }))
}

describe('CookbookIndex', () => {
  it('lists every recipe with a count, a search box, a tags picker and type chips in the fixed order', () => {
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
    expect(screen.getByRole('combobox', { name: 'Tags' })).toBeVisible()

    // only types that have recipes, in the fixed order (Breakfast, Dinner, Bread)
    const group = screen.getByRole('group', { name: 'Filter by type' })
    expect(
      within(group)
        .getAllByRole('checkbox')
        .map((c) => (c as HTMLInputElement).labels?.[0]?.textContent)
    ).toEqual(['Breakfast', 'Dinner', 'Bread'])
    expect(
      screen.queryByRole('button', { name: 'Clear filters' })
    ).not.toBeInTheDocument()
    // the old 16-chip tag group is gone
    expect(
      screen.queryByRole('group', { name: 'Filter by tag' })
    ).not.toBeInTheDocument()
  })

  it('offers the tags with counts, most used first', async () => {
    const user = userEvent.setup()
    render(<CookbookIndex items={items} />)

    await user.click(screen.getByRole('combobox', { name: 'Tags' }))

    expect(
      within(screen.getByRole('listbox'))
        .getAllByRole('option')
        .map((o) => o.textContent)
    ).toEqual([
      'Baking (1)',
      'Beef (1)',
      'Chicken (1)',
      'Pasta (1)',
      'Sourdough (1)'
    ])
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

  it('filters by type (any of) and then by tag, writing type and tag to the URL', async () => {
    const user = userEvent.setup()
    render(<CookbookIndex items={items} />)

    await user.click(screen.getByRole('checkbox', { name: 'Dinner' }))
    expect(cardTitles()).toEqual(['Jalapeño Popper Meatballs', 'Chicken Pasta'])
    expect(bar.state.search).toBe('type=Dinner')

    await pickTag(user, 'Chicken (1)')

    expect(cardTitles()).toEqual(['Chicken Pasta'])
    expect(bar.state.search).toBe('type=Dinner&tag=Chicken')
    expect(screen.getByRole('checkbox', { name: 'Dinner' })).toBeChecked()

    await user.click(screen.getByRole('checkbox', { name: 'Breakfast' }))
    // any-of: Dinner or Breakfast, still needing the Chicken tag
    expect(cardTitles()).toEqual(['Chicken Pasta'])
  })

  it('reads type and tag from the URL on load, ignoring values that are not in the data', () => {
    bar.state.search = 'q=cream&type=Dinner&type=Lunch&tag=Beef&tag=Nope'
    render(<CookbookIndex items={items} />)

    expect(
      screen.getByRole('searchbox', { name: 'Search recipes' })
    ).toHaveValue('cream')
    expect(cardTitles()).toEqual(['Jalapeño Popper Meatballs'])
    expect(screen.getByRole('checkbox', { name: 'Dinner' })).toBeChecked()
    expect(screen.queryByRole('checkbox', { name: 'Lunch' })).toBeNull()
  })

  it('follows the URL when it changes under it, as Back and Forward do', async () => {
    const user = userEvent.setup()
    render(<CookbookIndex items={items} />)

    await user.click(screen.getByRole('checkbox', { name: 'Bread' }))
    expect(cardTitles()).toEqual(['Sourdough Bread'])

    // what the browser does on Back: the URL changes without this component acting
    act(() => bar.go('/cookbook?q=chicken', 'replace'))

    expect(cardTitles()).toEqual(['Chicken Pasta'])
    expect(
      screen.getByRole('searchbox', { name: 'Search recipes' })
    ).toHaveValue('chicken')
    expect(screen.getByRole('checkbox', { name: 'Bread' })).not.toBeChecked()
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

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(cardTitles()).toHaveLength(3)
    expect(bar.state.search).toBe('')
  })

  it('clears search, types and tags together from the control row', async () => {
    const user = userEvent.setup()
    render(<CookbookIndex items={items} />)

    await user.click(screen.getByRole('checkbox', { name: 'Dinner' }))
    await pickTag(user, 'Beef (1)')
    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(cardTitles()).toHaveLength(3)
    expect(screen.getByRole('checkbox', { name: 'Dinner' })).not.toBeChecked()
    expect(bar.state.search).toBe('')
  })

  it('says so when there are no recipes at all', () => {
    render(<CookbookIndex items={[]} />)

    expect(screen.getByText('No recipes yet.')).toBeVisible()
  })

  it('shows the count and the clear button in orange once a filter is active', async () => {
    const user = userEvent.setup()
    render(<CookbookIndex items={items} />)

    expect(screen.getByRole('status').style.color).toBe(
      'var(--mantine-color-dimmed)'
    )

    await user.click(screen.getByRole('checkbox', { name: 'Dinner' }))

    expect(screen.getByRole('status').style.color).toBe(
      'var(--mantine-color-ember-text)'
    )
    expect(
      screen
        .getByRole('button', { name: 'Clear filters' })
        .style.getPropertyValue('--button-color')
    ).toBe('var(--mantine-color-ember-outline)')
  })

  it('labels the tags picker "Tags": picking shows a removable pill and filters, removing restores', async () => {
    const user = userEvent.setup()
    render(<CookbookIndex items={items} />)

    const picker = screen.getByRole('combobox', { name: 'Tags' })
    expect(screen.getByText('Tags', { selector: 'label' })).toBeVisible()

    await user.click(picker)
    await user.click(screen.getByRole('option', { name: 'Chicken (1)' }))

    expect(cardTitles()).toEqual(['Chicken Pasta'])
    // the chosen tag is a pill with a remove button
    const pill = screen
      .getByText('Chicken (1)')
      .closest('.mantine-MultiSelect-pill')!
    expect(pill).toBeVisible()

    // Mantine marks the pill's remove button aria-hidden (keyboard users clear
    // with Backspace), so it is found by element, not by role
    await user.click(pill.querySelector('button')!)

    expect(cardTitles()).toHaveLength(3)
    expect(bar.state.search).toBe('')
    expect(
      screen.queryByText('Chicken (1)', {
        selector: '.mantine-MultiSelect-pill *'
      })
    ).toBeNull()
  })

  it('names the type chip group "Filter by type" and checks the selected chip', async () => {
    const user = userEvent.setup()
    render(<CookbookIndex items={items} />)

    const group = screen.getByRole('group', { name: 'Filter by type' })
    const dinner = within(group).getByRole('checkbox', { name: 'Dinner' })

    // Mantine renders each chip as a checkbox input, so the state is "checked"
    expect(dinner).not.toBeChecked()

    await user.click(dinner)

    expect(dinner).toBeChecked()
    expect(
      within(group).getByRole('checkbox', { name: 'Bread' })
    ).not.toBeChecked()
  })

  it('keeps the search box, tags and author pickers in the same three grid cells after picking three tags', async () => {
    const user = userEvent.setup()
    render(<CookbookIndex items={items} />)

    const cell = (label: RegExp | string) =>
      screen
        .getByRole(label === 'Tags' ? 'combobox' : 'searchbox', {
          name: label
        })
        .closest('.mantine-SimpleGrid-root > *')!
    const grid = () => cell('Tags').parentElement!
    // the cells are the three labelled controls; Mantine also puts a style element, the
    // picker's (hidden) dropdown and its form input in the grid, none of them in the layout
    const cells = () =>
      [...grid().children].filter((c) =>
        c.classList.contains('mantine-InputWrapper-root')
      )

    expect(grid()).toBe(cell('Search recipes').parentElement)
    expect(cells()).toHaveLength(3)
    const before = cells()

    await pickTag(user, 'Baking (1)')
    await pickTag(user, 'Beef (1)')
    await pickTag(user, 'Chicken (1)')

    expect(cells()).toHaveLength(3)
    // the very same three cells, in the same order
    expect(before.every((node, i) => cells()[i] === node)).toBe(true)
  })

  it('offers the authors with counts, most used first', async () => {
    const user = userEvent.setup()
    render(<CookbookIndex items={items} />)

    await user.click(screen.getByRole('combobox', { name: 'Author' }))

    expect(
      within(screen.getByRole('listbox'))
        .getAllByRole('option')
        .map((o) => o.textContent)
    ).toEqual(['Tanner Juby (2)', 'Tracie Juby (1)'])
  })

  it('filters by author (any of), writing author after tag in the URL', async () => {
    const user = userEvent.setup()
    render(<CookbookIndex items={items} />)

    await pickAuthor(user, 'Tracie Juby (1)')
    expect(cardTitles()).toEqual(['Sourdough Bread'])
    expect(bar.state.search).toBe('author=Tracie+Juby')

    await pickAuthor(user, 'Tanner Juby (2)')
    expect(cardTitles()).toHaveLength(3)

    await pickTag(user, 'Chicken (1)')
    expect(cardTitles()).toEqual(['Chicken Pasta'])
    expect(bar.state.search).toBe(
      'tag=Chicken&author=Tracie+Juby&author=Tanner+Juby'
    )
    expect(screen.getByRole('status').style.color).toBe(
      'var(--mantine-color-ember-text)'
    )
  })

  it('reads author from the URL on load, ignoring names that are not in the data', () => {
    bar.state.search = 'author=Nobody&author=Tracie+Juby'
    render(<CookbookIndex items={items} />)

    expect(cardTitles()).toEqual(['Sourdough Bread'])
    expect(screen.getByRole('status').style.color).toBe(
      'var(--mantine-color-ember-text)'
    )
  })

  it('shows no author picker when no recipe has an author', () => {
    render(
      <CookbookIndex items={items.map((entry) => ({ ...entry, author: '' }))} />
    )

    expect(screen.queryByRole('combobox', { name: 'Author' })).toBeNull()
    expect(screen.getByRole('combobox', { name: 'Tags' })).toBeVisible()
  })

  it('clears the author with "Clear filters", also from the empty state', async () => {
    const user = userEvent.setup()
    render(<CookbookIndex items={items} />)

    await pickAuthor(user, 'Tracie Juby (1)')
    await user.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(cardTitles()).toHaveLength(3)
    expect(bar.state.search).toBe('')

    await pickAuthor(user, 'Tracie Juby (1)')
    await user.type(
      screen.getByRole('searchbox', { name: 'Search recipes' }),
      'chicken'
    )
    expect(screen.getByText('Nothing matches.')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(cardTitles()).toHaveLength(3)
    expect(bar.state.search).toBe('')
  })
})
