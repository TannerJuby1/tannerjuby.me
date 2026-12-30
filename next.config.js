import legacyRedirects from './lib/legacy-redirects.json' with { type: 'json' }

export default {
  // The old site served recipes and projects at the root. The set is closed
  // (see lib/legacy-redirects.test.ts); renaming a published slug needs an
  // edit in lib/legacy-redirects.json.
  async redirects() {
    return [
      {
        source: '/blog',
        destination: '/portfolio',
        permanent: true
      },
      {
        source: '/tanner-juby',
        destination: '/',
        permanent: true
      },
      ...Object.entries(legacyRedirects).map(([source, destination]) => ({
        source,
        destination,
        permanent: true
      }))
    ]
  },
  // The topographic SVGs in public/topo are not hashed and change rarely, so
  // they are cached for a week (Next's default for public files is max-age=0).
  async headers() {
    return [
      {
        source: '/topo/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=604800, stale-while-revalidate=86400'
          }
        ]
      }
    ]
  },
  staticPageGenerationTimeout: 300,
  experimental: {
    // Notion allows about 3 requests a second per token, so pages are
    // generated one at a time in one worker (the timeout above is per page).
    staticGenerationMaxConcurrency: 1,
    staticGenerationMinPagesPerWorker: 1000,
    staticGenerationRetryCount: 2,
    optimizePackageImports: ['@mantine/core', '@mantine/hooks']
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'www.notion.so' },
      { protocol: 'https', hostname: 'notion.so' },
      { protocol: 'https', hostname: 'app.notion.com' },
      { protocol: 'https', hostname: 'file.notion.com' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 's3.us-west-2.amazonaws.com' },
      { protocol: 'https', hostname: 'img.notionusercontent.com' }
    ],
    formats: ['image/avif', 'image/webp'],
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;"
  }
}
