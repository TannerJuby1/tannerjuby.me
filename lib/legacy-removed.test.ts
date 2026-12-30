import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const legacyPackages = [
  'notion-client',
  'react-notion-x',
  'notion-utils',
  'notion-types',
  'react-tweet',
  'react-body-classname',
  '@types/react-body-classname',
  'react-use',
  'classnames',
  'expiry-map',
  'p-map',
  'p-memoize',
  'ky',
  'lqip-modern',
  '@keyvhq/core',
  '@keyvhq/redis',
  'katex',
  'prismjs',
  '@types/prismjs'
]

// Paths relative to the repo root, without extension unless the file is a
// stylesheet. A directory entry ends with "/".
const deletedModules = [
  'components/NotionPage',
  'components/NotionPageRoute',
  'components/NotionPageHeader',
  'components/Footer',
  'components/PageAside',
  'components/PageActions',
  'components/PageSocial',
  'components/PageSocial.module.css',
  'components/GitHubShareButton',
  'components/Page404',
  'components/ErrorPage',
  'components/Loading',
  'components/LoadingIcon',
  'components/styles.module.css',
  'lib/notion',
  'lib/notion-api',
  'lib/get-site-map',
  'lib/resolve-notion-page',
  'lib/get-page-data',
  'lib/map-page-url',
  'lib/get-canonical-page-id',
  'lib/page-metadata',
  'lib/get-social-image-url',
  'lib/map-image-url',
  'lib/search-notion',
  'lib/preview-images',
  'lib/get-tweets',
  'lib/get-page-tweet',
  'lib/oembed',
  'lib/acl',
  'lib/db',
  'lib/use-dark-mode',
  'lib/bootstrap-client',
  'lib/merge-navigation-record-maps',
  'lib/types',
  'lib/icons/',
  'lib/fonts/inter-semibold',
  'app/api/search-notion/',
  'app/api/social-image/',
  'styles/notion.css',
  'styles/prism-theme.css'
]

const legacySiteConfigFields = [
  'rootNotionPageId',
  'rootNotionSpaceId',
  'defaultPageIcon',
  'defaultPageCover',
  'defaultPageCoverPosition',
  'isPreviewImageSupportEnabled',
  'isRedisEnabled',
  'pageUrlOverrides',
  'navigationStyle',
  'navigationLinks'
]

const skippedDirectories = new Set(['node_modules', 'docs', 'public'])

function listSources(directory: string): string[] {
  const files: string[] = []

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || skippedDirectories.has(entry.name)) {
      continue
    }

    const path = join(directory, entry.name)

    if (entry.isDirectory()) {
      files.push(...listSources(path))
    } else if (/\.(ts|tsx|js|mjs|cjs)$/.test(entry.name)) {
      files.push(path)
    }
  }

  return files
}

// Source files that are scanned: app/, components/, lib/, scripts/ and the
// config files in the repo root.
const sources = listSources(root).filter((file) => {
  const relative = file.slice(root.length + 1)
  return (
    /^(app|components|lib|scripts)\//.test(relative) || !relative.includes('/')
  )
})

function importSpecifiers(source: string): string[] {
  return [...source.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map(
    (match) => match[1]!
  )
}

function packageName(specifier: string): string {
  const parts = specifier.split('/')
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0]!
}

test('the scan covers the source folders and the root config files', () => {
  const relatives = sources.map((file) => file.slice(root.length + 1))

  assert.ok(relatives.includes('app/layout.tsx'))
  assert.ok(relatives.includes('lib/config.ts'))
  assert.ok(relatives.includes('next.config.js'))
  assert.ok(relatives.includes('site.config.ts'))
  assert.ok(relatives.some((file) => file.startsWith('components/')))
  assert.ok(relatives.some((file) => file.startsWith('scripts/')))
})

test('no source imports a legacy package', () => {
  const offenders: string[] = []

  for (const file of sources) {
    for (const specifier of importSpecifiers(readFileSync(file, 'utf8'))) {
      if (specifier.startsWith('.') || specifier.startsWith('@/')) {
        continue
      }

      const name = packageName(specifier)

      if (legacyPackages.includes(name) || name.startsWith('@keyvhq/')) {
        offenders.push(`${file.slice(root.length + 1)} imports ${specifier}`)
      }
    }
  }

  assert.deepEqual(offenders, [])
})

test('the legacy stylesheets of removed libraries are not imported', () => {
  const offenders: string[] = []

  for (const file of sources) {
    for (const specifier of importSpecifiers(readFileSync(file, 'utf8'))) {
      if (/^(katex|prismjs|react-notion-x)\//.test(specifier)) {
        offenders.push(`${file.slice(root.length + 1)} imports ${specifier}`)
      }
    }
  }

  assert.deepEqual(offenders, [])
})

test('the deleted modules are gone', () => {
  const stillThere = deletedModules.filter((module) => {
    if (module.endsWith('/') || /\.(css)$/.test(module)) {
      return existsSync(join(root, module))
    }

    return ['.ts', '.tsx'].some((extension) =>
      existsSync(join(root, module + extension))
    )
  })

  assert.deepEqual(stillThere, [])
})

test('no source imports a deleted module', () => {
  const offenders: string[] = []

  for (const file of sources) {
    for (const specifier of importSpecifiers(readFileSync(file, 'utf8'))) {
      if (!specifier.startsWith('.') && !specifier.startsWith('@/')) {
        continue
      }

      const target = (
        specifier.startsWith('@/')
          ? resolve(root, specifier.slice(2))
          : resolve(dirname(file), specifier)
      )
        .slice(root.length + 1)
        .replace(/\.(ts|tsx)$/, '')

      const hit = deletedModules.some((module) => {
        if (module.endsWith('/')) {
          return target.startsWith(module)
        }

        return target === module.replace(/\.(ts|tsx)$/, '')
      })

      if (hit) {
        offenders.push(`${file.slice(root.length + 1)} imports ${specifier}`)
      }
    }
  }

  assert.deepEqual(offenders, [])
})

test('package.json lists no legacy package and no deps scripts', () => {
  const manifest = JSON.parse(
    readFileSync(join(root, 'package.json'), 'utf8')
  ) as {
    dependencies?: Record<string, string>
    devDependencies?: Record<string, string>
    scripts?: Record<string, string>
  }
  const listed = [
    ...Object.keys(manifest.dependencies ?? {}),
    ...Object.keys(manifest.devDependencies ?? {})
  ]

  assert.deepEqual(
    listed.filter(
      (name) => legacyPackages.includes(name) || name.startsWith('@keyvhq/')
    ),
    []
  )
  assert.deepEqual(
    Object.keys(manifest.scripts ?? {}).filter((name) =>
      name.startsWith('deps:')
    ),
    []
  )
})

test('site.config.ts keeps none of the legacy fields', () => {
  const config = readFileSync(join(root, 'site.config.ts'), 'utf8')
  const present = legacySiteConfigFields.filter((field) =>
    new RegExp(`\\b${field}\\b`).test(config)
  )

  assert.deepEqual(present, [])
})

test('importSpecifiers finds every import form used in this codebase', () => {
  const source = [
    "import { a } from 'from-pkg'",
    "import 'side-effect-pkg'",
    "const lazy = await import('dynamic-pkg')",
    "export * from 'reexport-pkg'",
    "export { b } from './relative'"
  ].join('\n')

  assert.deepEqual(importSpecifiers(source), [
    'from-pkg',
    'side-effect-pkg',
    'dynamic-pkg',
    'reexport-pkg',
    './relative'
  ])
})

test('.env.example lists none of the legacy variables', () => {
  const lines = readFileSync(join(root, '.env.example'), 'utf8').split('\n')
  const legacy = lines.filter((line) =>
    /(NOTION_API_BASE_URL|TWITTER_ACCESS_TOKEN|REDIS_)/.test(line)
  )

  assert.deepEqual(legacy, [])
})

test('site.config.ts still defines the seven Notion data source ids', () => {
  const config = readFileSync(join(root, 'site.config.ts'), 'utf8')
  const ids = [
    'cookbookDataSourceId',
    'portfolioDataSourceId',
    'siteSettingsDataSourceId',
    'ingredientsDataSourceId',
    'recipeIngredientsDataSourceId',
    'resumeEntriesDataSourceId',
    'skillGroupsDataSourceId'
  ]

  for (const id of ids) {
    assert.match(config, new RegExp(`\\b${id}:\\s*'[^']+'`), id)
  }
})
