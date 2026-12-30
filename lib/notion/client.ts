import { Client } from '@notionhq/client'

// Pinned on purpose: the SDK's own default is older, and the response shapes
// (for example `filter_properties`) differ between versions.
export const notionVersion = '2026-12-01'

export function createNotionClient(auth: string): Client {
  return new Client({ auth, notionVersion })
}
