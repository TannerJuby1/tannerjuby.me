'use client'

import {
  Button,
  Chip,
  Group,
  Menu,
  MultiSelect,
  SimpleGrid,
  Stack,
  Text,
  TextInput
} from '@mantine/core'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent
} from 'react'

import {
  authorCounts,
  filterRecipes,
  groupRecipesByType,
  readFilters,
  tagCounts,
  typeCounts,
  writeFilters,
  type CookbookFilters
} from '../../../../lib/cookbook/cookbook'
import type { DownloadLink } from '../../../../lib/pdf/editions'
import { FilterChip } from '../../../shared/primitives/FilterChip'
import { FilterRow } from '../../../shared/primitives/FilterRow'
import { SectionHeading } from '../../../shared/primitives/SectionHeading'
import { RecipeCard, type RecipeCardItem } from '../RecipeCard'

const maxQueryLength = 100

function RecipeGrid({ items }: { items: RecipeCardItem[] }) {
  return (
    <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
      {items.map((item) => (
        <RecipeCard key={item.id} item={item} />
      ))}
    </SimpleGrid>
  )
}

// One section per Type, in the shared order, alphabetical inside a group.
function GroupedRecipes({ items }: { items: RecipeCardItem[] }) {
  return (
    <Stack gap='xl'>
      {groupRecipesByType(items).map(({ type, recipes }) => (
        <Stack key={type} gap='md'>
          <SectionHeading>
            {type}{' '}
            <Text span c='dimmed' fz='md' fw='normal'>
              {recipes.length}
            </Text>
          </SectionHeading>
          <RecipeGrid items={recipes} />
        </Stack>
      ))}
    </Stack>
  )
}

const downloadFailed = 'Could not download. Try again.'

// Fetches the PDF, then saves it, so the button can show a loader until the
// file is really here (the first request can build the PDF and take a while).
async function savePdf({ href, file }: DownloadLink) {
  const response = await fetch(href)

  if (
    !response.ok ||
    !response.headers.get('content-type')?.includes('application/pdf')
  ) {
    throw new Error(`Download failed: ${response.status}`)
  }

  const url = URL.createObjectURL(await response.blob())

  try {
    const link = document.createElement('a')

    link.href = url
    link.download = file
    document.body.append(link)
    link.click()
    link.remove()
  } finally {
    URL.revokeObjectURL(url)
  }
}

// The items stay real links (`a` with `download`, not next/link: they are
// files, not pages) so they work without JavaScript; with it, the click is
// taken over to show the loading state.
function DownloadMenu({ downloads }: { downloads: DownloadLink[] }) {
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)

  async function download(event: MouseEvent, link: DownloadLink) {
    event.preventDefault()

    if (loading) return

    setFailed(false)
    setLoading(true)

    try {
      await savePdf(link)
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Stack gap={4} align='flex-end'>
      <Menu position='bottom-end' disabled={loading}>
        <Menu.Target>
          <Button
            variant='default'
            loading={loading}
            disabled={loading}
            aria-busy={loading}
          >
            Download
          </Button>
        </Menu.Target>
        <Menu.Dropdown>
          {downloads.map((link) => (
            <Menu.Item
              key={link.key}
              component='a'
              href={link.href}
              download
              onClick={(event: MouseEvent) => download(event, link)}
            >
              <Text span display='block'>
                {link.title}
              </Text>
              <Text span display='block' fz='sm' c='dimmed'>
                {link.count} recipes
              </Text>
            </Menu.Item>
          ))}
        </Menu.Dropdown>
      </Menu>
      {failed && (
        <Text role='alert' fz='sm' c='red'>
          {downloadFailed}
        </Text>
      )}
    </Stack>
  )
}

// The filters live in the URL, so Back, Forward and a shared link restore them.
function FilterableRecipes({
  items,
  downloads
}: {
  items: RecipeCardItem[]
  downloads: DownloadLink[]
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const types = useMemo(() => typeCounts(items), [items])
  const counts = useMemo(() => tagCounts(items), [items])
  const tagOptions = useMemo(
    () =>
      counts.map(({ tag, count }) => ({
        value: tag,
        label: `${tag} (${count})`
      })),
    [counts]
  )
  const authors = useMemo(() => authorCounts(items), [items])
  const authorOptions = useMemo(
    () =>
      authors.map(({ tag, count }) => ({
        value: tag,
        label: `${tag} (${count})`
      })),
    [authors]
  )
  const filters = readFilters(searchParams, {
    types: types.map(({ type }) => type),
    tags: counts.map(({ tag }) => tag),
    authors: authors.map(({ tag }) => tag)
  })

  // The box shows what was typed at once; the URL catches up. `written` holds
  // the values sent to the URL and not yet seen back, so a lagging URL does not
  // overwrite newer typing, while any other change (Back, Forward) does.
  const [query, setQuery] = useState(filters.q)
  const written = useRef<string[]>([])
  useEffect(() => {
    const seen = written.current.lastIndexOf(filters.q)

    if (seen >= 0) {
      written.current.splice(0, seen + 1)
      return
    }

    written.current = []
    setQuery(filters.q)
  }, [filters.q])

  const current: CookbookFilters = { ...filters, q: query }
  const visible = filterRecipes(items, current)
  const active =
    query.trim() !== '' ||
    filters.types.length > 0 ||
    filters.tags.length > 0 ||
    filters.authors.length > 0

  function go(next: CookbookFilters, mode: 'push' | 'replace') {
    const search = writeFilters(next)

    router[mode](search ? `${pathname}?${search}` : pathname, { scroll: false })
  }

  function search(value: string) {
    setQuery(value)
    written.current.push(value.trim() ? value : '')
    // typing replaces the entry, so Back leaves the page instead of undoing letters
    go({ ...filters, q: value }, 'replace')
  }

  function clear() {
    setQuery('')
    go({ q: '', types: [], tags: [], authors: [] }, 'push')
  }

  return (
    <Stack gap='lg'>
      <Stack gap='sm'>
        <TextInput
          type='search'
          label='Search recipes'
          placeholder='Recipes, ingredients, tags…'
          maxLength={maxQueryLength}
          value={query}
          onChange={(event) => search(event.currentTarget.value)}
        />
        <FilterRow>
          <MultiSelect
            label='Tags'
            placeholder={filters.tags.length ? undefined : 'Pick tags'}
            data={tagOptions}
            value={filters.tags}
            onChange={(tags) => go({ ...current, tags }, 'push')}
            nothingFoundMessage='No such tag'
            searchable
            clearable
            hidePickedOptions
          />
          {authors.length > 0 && (
            <MultiSelect
              label='Author'
              placeholder={filters.authors.length ? undefined : 'Pick authors'}
              data={authorOptions}
              value={filters.authors}
              onChange={(next) => go({ ...current, authors: next }, 'push')}
              nothingFoundMessage='No such author'
              searchable
              clearable
              hidePickedOptions
            />
          )}
        </FilterRow>
        <Chip.Group
          multiple
          value={filters.types}
          onChange={(selected) => go({ ...current, types: selected }, 'push')}
        >
          <Group gap='xs' role='group' aria-label='Filter by type'>
            {types.map(({ type }) => (
              <FilterChip key={type} value={type}>
                {type}
              </FilterChip>
            ))}
          </Group>
        </Chip.Group>
        <Group justify='space-between' mih={36}>
          <Text
            role='status'
            aria-live='polite'
            c={active ? 'ember' : 'dimmed'}
          >
            {visible.length} of {items.length} recipes
          </Text>
          <Group gap='xs'>
            {active && visible.length > 0 && (
              <Button variant='outline' color='ember' onClick={clear}>
                Clear filters
              </Button>
            )}
            {downloads.length > 0 && <DownloadMenu downloads={downloads} />}
          </Group>
        </Group>
      </Stack>
      {items.length === 0 ? (
        <Text>No recipes yet.</Text>
      ) : visible.length === 0 ? (
        <Stack gap='xs' align='flex-start'>
          <Text>Nothing matches.</Text>
          <Button variant='outline' color='ember' onClick={clear}>
            Clear filters
          </Button>
        </Stack>
      ) : (
        <GroupedRecipes items={visible} />
      )}
    </Stack>
  )
}

// Reading the URL needs a Suspense boundary on a static page; until the client
// takes over, the unfiltered list is what the HTML contains.
export function CookbookIndex({
  items,
  downloads = []
}: {
  items: RecipeCardItem[]
  downloads?: DownloadLink[]
}) {
  return (
    <Suspense fallback={<GroupedRecipes items={items} />}>
      <FilterableRecipes items={items} downloads={downloads} />
    </Suspense>
  )
}
