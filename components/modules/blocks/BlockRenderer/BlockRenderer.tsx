import {
  Anchor,
  Divider,
  Grid,
  GridCol,
  List,
  ListItem,
  Stack,
  Text,
  Title
} from '@mantine/core'

import type {
  Block,
  ListItem as ListItemData
} from '../../../../lib/notion/blocks'
import { headingIds } from '../../../../lib/notion/headings'
import { BookmarkBlock } from '../BookmarkBlock'
import { ImageBlock } from '../ImageBlock'
import { RichText } from '../RichText'

type BlockRendererProps = {
  blocks: Block[]
}

// The id of every heading block, so the page's table of contents can link to it.
type Ids = Map<Block, string>

type BlocksProps = BlockRendererProps & { ids: Ids }

const columnCount = 12

// Mantine's dot-notation parts (`List.Item`, `Grid.Col`) are undefined in a
// server component, so the parts are imported by name.

// Block types are short snake_case names from Notion. Anything else is not
// echoed into the log.
const safeType = (type: string) =>
  /^[a-z0-9_]{1,40}$/.test(type) ? type : 'unknown'

// Whether a block shows anything. Empty containers (a list with no items, a
// column with nothing in it) render nothing instead of a blank gap.
function hasContent(block: Block): boolean {
  switch (block.type) {
    case 'heading':
    case 'paragraph':
      return block.runs.length > 0
    case 'list':
      return block.items.some(
        (item) => item.runs.length > 0 || item.children.some(hasContent)
      )
    case 'columns':
      return block.columns.some((column) => column.blocks.some(hasContent))
    case 'unsupported':
      return false
    default:
      return true
  }
}

// Unsupported blocks show nothing but are reported once per render, by type
// only, wherever they sit in the tree.
function warnUnsupported(blocks: Block[]) {
  for (const block of blocks) {
    if (block.type === 'unsupported') {
      console.warn(
        `Unsupported Notion block type: ${safeType(block.blockType)}`
      )
    } else if (block.type === 'list') {
      for (const item of block.items) {
        warnUnsupported(item.children)
      }
    } else if (block.type === 'columns') {
      for (const column of block.columns) {
        warnUnsupported(column.blocks)
      }
    }
  }
}

function Item({ item, ids }: { item: ListItemData; ids: Ids }) {
  return (
    <ListItem>
      <RichText runs={item.runs} />
      <Blocks blocks={item.children} ids={ids} />
    </ListItem>
  )
}

function BlockView({ block, ids }: { block: Block; ids: Ids }) {
  switch (block.type) {
    case 'heading':
      // The page's own title is the h1, so headings start at h2.
      return (
        <Title order={(block.level + 1) as 2 | 3 | 4 | 5} id={ids.get(block)}>
          <RichText runs={block.runs} />
        </Title>
      )
    case 'paragraph':
      return (
        <Text>
          <RichText runs={block.runs} />
        </Text>
      )
    case 'list':
      return (
        <List type={block.ordered ? 'ordered' : 'unordered'} spacing='xs'>
          {block.items.map((item, index) => (
            <Item key={index} item={item} ids={ids} />
          ))}
        </List>
      )
    case 'image':
      return <ImageBlock src={block.src} caption={block.caption} />
    case 'file':
      // A download from our own route, so a plain anchor and not a client link.
      return (
        <Anchor href={block.src} target='_blank' rel='noopener noreferrer'>
          {block.name}
        </Anchor>
      )
    case 'bookmark':
      return <BookmarkBlock url={block.url} caption={block.caption} />
    case 'columns':
      return (
        <Grid gap='lg'>
          {block.columns
            .filter((column) => column.blocks.some(hasContent))
            .map((column, index) => (
              <GridCol
                key={index}
                span={{
                  base: columnCount,
                  sm: Math.max(1, Math.round(column.ratio * columnCount))
                }}
              >
                <Blocks blocks={column.blocks} ids={ids} />
              </GridCol>
            ))}
        </Grid>
      )
    case 'divider':
      return <Divider />
    case 'unsupported':
      return null
  }
}

function Blocks({ blocks, ids }: BlocksProps) {
  const visible = blocks.filter(hasContent)

  if (visible.length === 0) {
    return null
  }

  return (
    <Stack gap='md'>
      {visible.map((block, index) => (
        <BlockView key={index} block={block} ids={ids} />
      ))}
    </Stack>
  )
}

export function BlockRenderer({ blocks }: BlockRendererProps) {
  warnUnsupported(blocks)

  return <Blocks blocks={blocks} ids={headingIds(blocks)} />
}
