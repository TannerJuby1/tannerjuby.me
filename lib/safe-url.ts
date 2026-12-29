// A link typed into Notion by hand; only https is linked.
export function safeHttpsUrl(url: string | undefined): string | undefined {
  if (!url) {
    return undefined
  }

  try {
    const parsed = new URL(url)
    // credentials in a link are a phishing shape and would be sent along
    const plain = !parsed.username && !parsed.password

    return parsed.protocol === 'https:' && plain ? parsed.href : undefined
  } catch {
    return undefined
  }
}
