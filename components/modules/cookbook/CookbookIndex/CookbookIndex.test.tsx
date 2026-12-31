import { act, waitFor } from '@testing-library/react'
import { useSyncExternalStore } from 'react'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type Mock
} from 'vitest'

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

    // grouped by type (Bread, then Dinner), alphabetical inside a group
    expect(cardTitles()).toEqual([
      'Sourdough Bread',
      'Chicken Pasta',
      'Jalapeño Popper Meatballs'
    ])
    expect(screen.getByRole('status')).toHaveTextContent('3 of 3 recipes')
    expect(
      screen.getByRole('searchbox', { name: 'Search recipes' })
    ).toBeVisible()
    expect(screen.getByRole('combobox', { name: 'Tags' })).toBeVisible()

    // only types that have recipes, in the fixed order (Bread, Breakfast, Dinner)
    const group = screen.getByRole('group', { name: 'Filter by type' })
    expect(
      within(group)
        .getAllByRole('checkbox')
        .map((c) => (c as HTMLInputElement).labels?.[0]?.textContent)
    ).toEqual(['Bread', 'Breakfast', 'Dinner'])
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
    expect(cardTitles()).toEqual(['Chicken Pasta', 'Jalapeño Popper Meatballs'])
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

  it('lays out Search on a row of its own, then Tags and Author in the grid, then the type chips', async () => {
    const user = userEvent.setup()
    render(<CookbookIndex items={items} />)

    const search = screen.getByRole('searchbox', { name: 'Search recipes' })
    const tags = screen.getByRole('combobox', { name: 'Tags' })
    const author = screen.getByRole('combobox', { name: 'Author' })
    const chips = screen.getByRole('group', { name: 'Filter by type' })

    const gridOf = (node: HTMLElement) =>
      node.closest('.mantine-SimpleGrid-root')
    expect(gridOf(search)).toBeNull()
    expect(gridOf(tags)).not.toBeNull()
    expect(gridOf(tags)).toBe(gridOf(author))
    // Tags before Author, both before the chips; Search before all of them
    const follows = (a: HTMLElement, b: HTMLElement) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
    expect(follows(search, tags)).toBe(true)
    expect(follows(tags, author)).toBe(true)
    expect(follows(author, chips)).toBe(true)

    const grid = gridOf(tags)!
    const cells = () =>
      [...grid.children].filter((c) =>
        c.classList.contains('mantine-InputWrapper-root')
      )
    expect(cells()).toHaveLength(2)
    const before = cells()

    await pickTag(user, 'Baking (1)')
    await pickTag(user, 'Beef (1)')
    await pickTag(user, 'Chicken (1)')

    // the very same two cells after picking three tags
    expect(cells()).toHaveLength(2)
    expect(before.every((node, i) => cells()[i] === node)).toBe(true)
  })

  it('groups recipes under type headings in the fixed order, alphabetical inside a group', () => {
    render(
      <CookbookIndex
        items={[
          item('zucchini', 'Zucchini Soup', { types: ['Soup'] }),
          item('cake', 'Cake', { types: ['Dessert'] }),
          item('bread-b', 'banana Bread', { types: ['Bread'] }),
          item('bread-a', 'Apple Bread', { types: ['Bread'] }),
          item('stew', 'Stew', { types: ['Brunch', 'Dinner'] }),
          item('slaw', 'Cole Slaw', { types: ['Salad', 'Lunch'] }),
          item('chips', 'Chips', { types: ['Snack'] }),
          item('plain', 'Plain Thing')
        ]}
      />
    )

    const headings = screen.getAllByRole('heading', { level: 2 })
    expect(headings.map((h) => h.textContent)).toEqual([
      'Bread 2',
      'Soup 1',
      'Dinner 1',
      'Salad 1',
      'Snack 1',
      'Dessert 1',
      'Other 1'
    ])
    expect(cardTitles()).toEqual([
      'Apple Bread',
      'banana Bread',
      'Zucchini Soup',
      'Stew',
      'Cole Slaw',
      'Chips',
      'Cake',
      'Plain Thing'
    ])
    expect(screen.getByText('2', { selector: 'h2 *' })).toBeVisible()
  })

  it('drops groups with no match when filtering and brings them back on clear', async () => {
    const user = userEvent.setup()
    render(<CookbookIndex items={items} />)

    const headingNames = () =>
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(headingNames()).toEqual(['Bread 1', 'Dinner 2'])

    await user.click(screen.getByRole('checkbox', { name: 'Dinner' }))
    expect(headingNames()).toEqual(['Dinner 2'])
    expect(screen.getByRole('status')).toHaveTextContent('2 of 3 recipes')

    await pickAuthor(user, 'Tanner Juby (2)')
    await pickTag(user, 'Chicken (1)')
    expect(headingNames()).toEqual(['Dinner 1'])

    await user.type(
      screen.getByRole('searchbox', { name: 'Search recipes' }),
      'zzzz'
    )
    expect(screen.queryAllByRole('heading', { level: 2 })).toHaveLength(0)

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(headingNames()).toEqual(['Bread 1', 'Dinner 2'])
    expect(screen.getByRole('status')).toHaveTextContent('3 of 3 recipes')
  })

  describe('Download menu', () => {
    const all = {
      key: 'all' as const,
      title: 'The Tanner Juby Cookbook',
      href: '/downloads/juby-cookbook.pdf',
      file: 'juby-cookbook.pdf',
      count: 212
    }
    const family = {
      key: 'family' as const,
      title: 'The Juby Family Cookbook',
      href: '/downloads/juby-family-cookbook.pdf',
      file: 'juby-family-cookbook.pdf',
      count: 166
    }
    const grandma = {
      key: 'grandma' as const,
      title: "Grandma Juby's Cookbook",
      href: '/downloads/grandma-juby-recipes.pdf',
      file: 'grandma-juby-recipes.pdf',
      count: 20
    }

    it('opens a menu of download links with counts', async () => {
      const user = userEvent.setup()
      render(<CookbookIndex items={items} downloads={[all, family, grandma]} />)

      expect(screen.queryByRole('menuitem')).toBeNull()
      await user.click(screen.getByRole('button', { name: 'Download' }))

      const entries = screen.getAllByRole('menuitem')
      expect(entries.map((e) => e.textContent)).toEqual([
        'The Tanner Juby Cookbook212 recipes',
        'The Juby Family Cookbook166 recipes',
        "Grandma Juby's Cookbook20 recipes"
      ])
      expect(entries.map((e) => e.getAttribute('href'))).toEqual([
        '/downloads/juby-cookbook.pdf',
        '/downloads/juby-family-cookbook.pdf',
        '/downloads/grandma-juby-recipes.pdf'
      ])
      expect(entries.every((e) => e.hasAttribute('download'))).toBe(true)
    })

    it('lists only the editions given', async () => {
      const user = userEvent.setup()
      render(<CookbookIndex items={items} downloads={[all]} />)

      await user.click(screen.getByRole('button', { name: 'Download' }))

      expect(screen.getAllByRole('menuitem')).toHaveLength(1)
      expect(screen.queryByText(/Family Cookbook/)).toBeNull()
      expect(screen.queryByText(/Grandma/)).toBeNull()
    })

    it('has no Download button when there is no edition', () => {
      const { rerender } = render(
        <CookbookIndex items={items} downloads={[]} />
      )
      expect(screen.queryByRole('button', { name: 'Download' })).toBeNull()

      rerender(<CookbookIndex items={items} />)
      expect(screen.queryByRole('button', { name: 'Download' })).toBeNull()
    })

    it('closes on Escape and returns focus to the button', async () => {
      const user = userEvent.setup()
      render(<CookbookIndex items={items} downloads={[all]} />)

      const button = screen.getByRole('button', { name: 'Download' })
      await user.click(button)
      expect(screen.getByRole('menuitem')).toBeVisible()

      await user.keyboard('{Escape}')

      expect(screen.queryByRole('menuitem')).toBeNull()
      expect(button).toHaveFocus()
    })

    describe('loading', () => {
      const pdf = (type = 'application/pdf', ok = true) => ({
        ok,
        headers: new Headers({ 'content-type': type }),
        blob: async () => new Blob(['%PDF'])
      })
      const deferred = <T,>() => {
        let resolve!: (value: T) => void
        let reject!: (reason: unknown) => void
        const promise = new Promise<T>((res, rej) => {
          resolve = res
          reject = rej
        })
        return { promise, resolve, reject }
      }

      let fetchMock: Mock<(href: string) => Promise<unknown>>
      let revoke: Mock<(url: string) => void>
      let create: Mock<() => string>
      let saved: Array<{ download: string; href: string }>

      beforeEach(() => {
        fetchMock = vi.fn<(href: string) => Promise<unknown>>()
        vi.stubGlobal('fetch', fetchMock)
        revoke = vi.fn<(url: string) => void>()
        create = vi.fn<() => string>(() => 'blob:fake')
        URL.createObjectURL = create
        URL.revokeObjectURL = revoke
        saved = []
        vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
          function (this: HTMLAnchorElement) {
            saved.push({ download: this.download, href: this.href })
          }
        )
      })
      afterEach(() => {
        vi.unstubAllGlobals()
        vi.restoreAllMocks()
      })

      const start = async (
        user: ReturnType<typeof userEvent.setup>,
        name: string
      ) => {
        await user.click(screen.getByRole('button', { name: 'Download' }))
        await user.click(
          screen.getByRole('menuitem', { name: new RegExp(name) })
        )
      }

      it('shows a loader and disables the button while the file loads, then saves it once and re-enables', async () => {
        const user = userEvent.setup()
        const pending = deferred<ReturnType<typeof pdf>>()
        fetchMock.mockReturnValue(pending.promise)
        render(<CookbookIndex items={items} downloads={[all, family]} />)

        await start(user, 'Juby Family')

        const button = screen.getByRole('button', { name: /Download/ })
        expect(fetchMock).toHaveBeenCalledTimes(1)
        expect(fetchMock.mock.calls[0]![0]).toBe(
          '/downloads/juby-family-cookbook.pdf'
        )
        expect(button).toBeDisabled()
        expect(button).toHaveAttribute('aria-busy', 'true')
        expect(button).toHaveAttribute('data-loading', 'true')
        expect(saved).toHaveLength(0)

        await act(async () => pending.resolve(pdf()))

        await waitFor(() => expect(button).toBeEnabled())
        expect(button).not.toHaveAttribute('aria-busy', 'true')
        expect(saved).toEqual([
          { download: 'juby-family-cookbook.pdf', href: 'blob:fake' }
        ])
        expect(revoke).toHaveBeenCalledWith('blob:fake')
        expect(screen.queryByRole('alert')).toBeNull()
      })

      it('does not start a second download while one is loading', async () => {
        const user = userEvent.setup()
        fetchMock.mockReturnValue(new Promise(() => {}))
        render(<CookbookIndex items={items} downloads={[all, family]} />)

        await start(user, 'Tanner Juby')
        await user.click(screen.getByRole('button', { name: /Download/ }))

        expect(screen.queryByRole('menuitem')).toBeNull()
        expect(fetchMock).toHaveBeenCalledTimes(1)
      })

      it('shows an alert and re-enables the button when the request fails, clearing it on the next attempt', async () => {
        const user = userEvent.setup()
        fetchMock.mockRejectedValueOnce(new Error('offline'))
        render(<CookbookIndex items={items} downloads={[all]} />)

        await start(user, 'Tanner Juby')

        expect(await screen.findByRole('alert')).toHaveTextContent(
          'Could not download. Try again.'
        )
        expect(screen.getByRole('button', { name: 'Download' })).toBeEnabled()
        expect(saved).toHaveLength(0)

        const pending = deferred<ReturnType<typeof pdf>>()
        fetchMock.mockReturnValueOnce(pending.promise)
        await start(user, 'Tanner Juby')
        expect(screen.queryByRole('alert')).toBeNull()

        await act(async () => pending.resolve(pdf()))
        await waitFor(() => expect(saved).toHaveLength(1))
      })

      it('treats a not-ok response as a failure', async () => {
        const user = userEvent.setup()
        fetchMock.mockResolvedValue(pdf('application/pdf', false))
        render(<CookbookIndex items={items} downloads={[all]} />)

        await start(user, 'Tanner Juby')

        expect(await screen.findByRole('alert')).toHaveTextContent(
          'Could not download. Try again.'
        )
        expect(saved).toHaveLength(0)
        expect(
          screen.getByRole('button', { name: 'Download' })
        ).not.toHaveAttribute('data-loading')
        expect(screen.getByRole('button', { name: 'Download' })).toBeEnabled()
      })

      it('treats a response that is not a PDF as a failure', async () => {
        const user = userEvent.setup()
        fetchMock.mockResolvedValue(pdf('text/html; charset=utf-8'))
        render(<CookbookIndex items={items} downloads={[all]} />)

        await start(user, 'Tanner Juby')

        expect(await screen.findByRole('alert')).toHaveTextContent(
          'Could not download. Try again.'
        )
        expect(saved).toHaveLength(0)
        expect(
          screen.getByRole('button', { name: 'Download' })
        ).not.toHaveAttribute('data-loading')
        expect(create).not.toHaveBeenCalled()
        expect(screen.getByRole('button', { name: 'Download' })).toBeEnabled()
      })
    })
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
