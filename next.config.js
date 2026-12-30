export default {
  async redirects() {
    return [
      {
        source: '/blog',
        destination: '/portfolio',
        permanent: true
      }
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
    optimizePackageImports: ['@mantine/core', '@mantine/hooks']
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'www.notion.so' },
      { protocol: 'https', hostname: 'notion.so' },
      { protocol: 'https', hostname: 'app.notion.com' },
      { protocol: 'https', hostname: 'file.notion.com' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'abs.twimg.com' },
      { protocol: 'https', hostname: 'pbs.twimg.com' },
      { protocol: 'https', hostname: 's3.us-west-2.amazonaws.com' },
      { protocol: 'https', hostname: 'img.notionusercontent.com' }
    ],
    formats: ['image/avif', 'image/webp'],
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;"
  }
}
