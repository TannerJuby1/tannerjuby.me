export interface TypeGroup<R extends { id: string; title: string }> {
  type: string
  recipes: R[]
}

export type ContentsEntry = {
  kind: 'group' | 'recipe'
  label: string
  page: number
}

// What the renderer calls a group's heading page (recipes use their id).
export const groupKey = (type: string) => `group:${type}`

// `pageOf` answers with the page a group heading (`groupKey`) or recipe (its id)
// starts on.
export function buildContents<R extends { id: string; title: string }>(
  groups: TypeGroup<R>[],
  pageOf: (key: string) => number
): ContentsEntry[] {
  return groups.flatMap(({ type, recipes }) => [
    { kind: 'group' as const, label: type, page: pageOf(groupKey(type)) },
    ...recipes.map((recipe) => ({
      kind: 'recipe' as const,
      label: recipe.title,
      page: pageOf(recipe.id)
    }))
  ])
}
