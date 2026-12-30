import {
  type BlockObjectResponse,
  type Client,
  collectPaginatedAPI,
  isFullBlock
} from '@notionhq/client'

// Plain data for a page body. Nothing here depends on the Notion SDK types, and
// nothing here holds a signed Notion URL: images and files carry a stable path.

export interface RichRun {
  text: string
  bold?: true
  italic?: true
  code?: true
  strikethrough?: true
  underline?: true
  href?: string
}

export interface ListItem {
  runs: RichRun[]
  children: Block[]
}

export type Block =
  | { type: 'heading'; level: 1 | 2 | 3 | 4; runs: RichRun[] }
  | { type: 'paragraph'; runs: RichRun[] }
  | { type: 'list'; ordered: boolean; items: ListItem[] }
  | { type: 'image'; src: string; caption: RichRun[] }
  | { type: 'file'; src: string; name: string; caption: RichRun[] }
  | { type: 'bookmark'; url: string; caption: RichRun[] }
  | { type: 'columns'; columns: Array<{ ratio: number; blocks: Block[] }> }
  | { type: 'divider' }
  // Only the type is kept, so a log line can never show content.
  | { type: 'unsupported'; blockType: string }

// A Notion block with its children attached (the API returns them separately).
export type RawBlock = BlockObjectResponse & { children?: RawBlock[] }

type NotionReader = Pick<Client, 'blocks'>

// Reads a page's blocks and, depth first, the children of every block that
// has some. Pagination uses the SDK helper.
export async function fetchPageBody(
  client: NotionReader,
  blockId: string
): Promise<RawBlock[]> {
  const results = await collectPaginatedAPI(client.blocks.children.list, {
    block_id: blockId
  })
  const blocks = results.filter(isFullBlock)

  // Sequential on purpose: a body has few nested blocks and Notion allows
  // about three requests a second.
  const withChildren: RawBlock[] = []
  for (const block of blocks) {
    withChildren.push(
      block.has_children
        ? { ...block, children: await fetchPageBody(client, block.id) }
        : block
    )
  }

  return withChildren
}

type RawRun = {
  plain_text: string
  href: string | null
  annotations: {
    bold: boolean
    italic: boolean
    strikethrough: boolean
    underline: boolean
    code: boolean
  }
}

const allowedSchemes = new Set(['http:', 'https:', 'mailto:', 'tel:'])

// Links come from the CMS, so keep only schemes a visitor should follow.
function safeUrl(value: string | null): string | undefined {
  try {
    return value && allowedSchemes.has(new URL(value).protocol)
      ? value
      : undefined
  } catch {
    return undefined
  }
}

function mapRuns(richText: RawRun[]): RichRun[] {
  return richText.map((run) => {
    const { bold, italic, code, strikethrough, underline } = run.annotations
    const href = safeUrl(run.href)

    return {
      text: run.plain_text,
      ...(bold && { bold: true as const }),
      ...(italic && { italic: true as const }),
      ...(code && { code: true as const }),
      ...(strikethrough && { strikethrough: true as const }),
      ...(underline && { underline: true as const }),
      ...(href && { href })
    }
  })
}

function heading(level: 1 | 2 | 3 | 4, richText: RawRun[]): Block {
  return { type: 'heading', level, runs: mapRuns(richText) }
}

// `mediaSrc` turns a block id into its stable image path, so signed URLs never
// enter the (cached) result.
export function mapBlocks(
  blocks: RawBlock[],
  mediaSrc: (blockId: string) => string
): Block[] {
  const mapped: Block[] = []

  for (const block of blocks) {
    const children = () => mapBlocks(block.children ?? [], mediaSrc)

    switch (block.type) {
      case 'heading_1':
        mapped.push(heading(1, block.heading_1.rich_text))
        break
      case 'heading_2':
        mapped.push(heading(2, block.heading_2.rich_text))
        break
      case 'heading_3':
        mapped.push(heading(3, block.heading_3.rich_text))
        break
      case 'heading_4':
        mapped.push(heading(4, block.heading_4.rich_text))
        break
      case 'paragraph':
        mapped.push({
          type: 'paragraph',
          runs: mapRuns(block.paragraph.rich_text)
        })
        break

      case 'bulleted_list_item':
      case 'numbered_list_item': {
        const ordered = block.type === 'numbered_list_item'
        const richText =
          block.type === 'numbered_list_item'
            ? block.numbered_list_item.rich_text
            : block.bulleted_list_item.rich_text
        const item: ListItem = {
          runs: mapRuns(richText),
          children: children()
        }
        const last = mapped.at(-1)

        // Consecutive items of one kind form one list.
        if (last?.type === 'list' && last.ordered === ordered) {
          last.items.push(item)
        } else {
          mapped.push({ type: 'list', ordered, items: [item] })
        }
        break
      }
      case 'image':
        mapped.push({
          type: 'image',
          src: mediaSrc(block.id),
          caption: mapRuns(block.image.caption)
        })
        break

      case 'file':
        mapped.push({
          type: 'file',
          src: mediaSrc(block.id),
          name: block.file.name,
          caption: mapRuns(block.file.caption)
        })
        break

      case 'bookmark': {
        const url = safeUrl(block.bookmark.url)

        mapped.push(
          url
            ? {
                type: 'bookmark',
                url,
                caption: mapRuns(block.bookmark.caption)
              }
            : { type: 'unsupported', blockType: block.type }
        )
        break
      }
      case 'column_list': {
        const columns = (block.children ?? []).filter(
          (child) => child.type === 'column'
        )

        mapped.push({
          type: 'columns',
          columns: columns.map((column) => ({
            // Notion omits the ratio when the columns are equal.
            ratio:
              column.type === 'column'
                ? (column.column.width_ratio ?? 1 / columns.length)
                : 1 / columns.length,
            blocks: mapBlocks(column.children ?? [], mediaSrc)
          }))
        })
        break
      }
      case 'divider':
        mapped.push({ type: 'divider' })
        break

      default:
        mapped.push({ type: 'unsupported', blockType: block.type })
    }
  }

  return mapped
}
