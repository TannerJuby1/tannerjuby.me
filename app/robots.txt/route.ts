import { host } from '@/lib/config'

export const dynamic = 'force-dynamic'

export function GET() {
  const body =
    process.env.VERCEL_ENV === 'production'
      ? `User-agent: *
Allow: /
Disallow: /api/

Sitemap: ${host}/sitemap.xml
`
      : `User-agent: *
Disallow: /

Sitemap: ${host}/sitemap.xml
`

  return new Response(body, {
    headers: {
      'Cache-Control': 'public, max-age=86400',
      'Content-Type': 'text/plain'
    }
  })
}
