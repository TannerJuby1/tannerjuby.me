import { slugHash } from '../topo/topo.ts'

// Highest priority first: a recipe tagged both Baking and Dessert gets the cake.
const topics: Array<[tag: string, emoji: string]> = [
  ['Sourdough', '🍞'],
  ['Dessert', '🍰'],
  ['Soup', '🍲'],
  ['Fish', '🐟'],
  ['Beef', '🥩'],
  ['Chicken', '🍗'],
  ['Pasta', '🍝'],
  ['Pork', '🥓'],
  ['Breakfast', '🥞'],
  ['Smoker', '🔥'],
  ['Crock Pot', '🍲'],
  ['Side', '🥗'],
  ['Salad', '🥗'],
  ['Baking', '🧁']
]

const fallbackEmoji = '🍽️'

// The emoji tile of a recipe with no photo: the first topic (in the priority
// order above) that is one of its tags, else the first one named in the title,
// else a plate. A recipe's own Notion icon is handled by the caller.
export function topicEmoji(tags: string[], title: string): string {
  const lower = new Set(tags.map((tag) => tag.toLowerCase()))
  const byTag = topics.find(([tag]) => lower.has(tag.toLowerCase()))

  if (byTag) return byTag[1]

  const byTitle = topics.find(([tag]) =>
    new RegExp(`\\b${tag}\\b`, 'i').test(title)
  )

  return byTitle ? byTitle[1] : fallbackEmoji
}

export const coverToneCount = 4

// Which of the four tile colours a card takes, from its slug.
export function coverTone(slug: string): number {
  return (slugHash(slug) >>> 4) % coverToneCount
}

// The big letter on a project's tile.
export function coverInitial(title: string): string {
  const match = title.match(/[\p{L}\p{N}]/u)

  return match ? match[0].toUpperCase() : '•'
}
