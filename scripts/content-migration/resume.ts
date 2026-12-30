// One-off migration helper (delete after cutover): reads the resume page as
// Notion Markdown and returns the structured pieces for the new databases.

export interface ResumeEntry {
  kind: 'Work' | 'Education'
  role: string
  company: string
  location: string
  start?: string
  end?: string
  roleNote?: string
  linkToPortfolio: boolean
  order: number
  bodyMarkdown: string
}

export interface SkillGroup {
  group: string
  items: string[]
  order: number
}

export interface MigratedResume {
  title: string
  phone?: string
  email?: string
  summary: string
  resumePdf?: string
  skills: SkillGroup[]
  entries: ResumeEntry[]
}

const months = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december'
]

// "August 2023" -> "2023-08-01"
export function monthYearToDate(text: string): string | undefined {
  const match = /([A-Za-z]+)\s+(\d{4})/.exec(text)
  const month = match ? months.indexOf(match[1]!.toLowerCase()) : -1
  return match && month >= 0
    ? `${match[2]}-${String(month + 1).padStart(2, '0')}-01`
    : undefined
}

// Commas inside parentheses belong to the item: "API Design (REST, OpenAPI)".
export function splitTopLevel(text: string): string[] {
  const parts: string[] = []
  let depth = 0
  let current = ''
  for (const char of text) {
    if (char === '(') depth++
    if (char === ')') depth--
    if (char === ',' && depth === 0) {
      parts.push(current.trim())
      current = ''
    } else {
      current += char
    }
  }
  if (current.trim()) parts.push(current.trim())
  return parts
}

const strip = (text: string) =>
  text
    .replaceAll(/<\/?(?:b|i)>/g, '')
    .replaceAll(/<br\s*\/?>/g, ' ')
    .trim()

export function parseResume(fetchText: string): MigratedResume {
  const content =
    /<content>\n?([\s\S]*?)\n?<\/content>/.exec(fetchText)?.[1] ?? ''
  const sections = new Map<string, string>()
  let header = content
  const firstSection = content.search(/^## /m)
  if (firstSection >= 0) header = content.slice(0, firstSection)

  for (const part of content.split(/^## /m).slice(1)) {
    const [name, ...rest] = part.split('\n')
    sections.set(name!.trim().toLowerCase(), rest.join('\n'))
  }

  const headerLines = header.split('\n')
  const infoLine = headerLines.find((line) => line.includes('<br')) ?? ''
  const [titlePart = '', contactPart = ''] = infoLine.split(/<br\s*\/?>/)

  const summary = (sections.get('profile') ?? '')
    .split('\n')
    .filter((line) => line.trim() && line.trim() !== '---')
    .join(' ')
    .trim()

  const skills = (sections.get('skills') ?? '')
    .split('\n')
    .map((line) => /^[-*]\s+<b>(.*?):<\/b>\s*(.*)$/.exec(line))
    .filter((match): match is RegExpExecArray => match !== null)
    .map((match, index) => ({
      group: match[1]!.trim(),
      items: splitTopLevel(match[2]!),
      order: index + 1
    }))

  const entries: ResumeEntry[] = []
  const experience = sections.get('experience') ?? ''
  for (const block of experience.split(/^### /m).slice(1)) {
    const [role = '', ...lines] = block.split('\n')
    const meta = lines.find((line) => line.includes('<b>')) ?? ''
    const [company = '', location = '', dates = ''] = meta
      .split(/\s*\\\|\s*/)
      .map(strip)
    const note = /<i>\((.*?)\)<\/i>/.exec(meta)?.[1]
    const [startText = '', endText = ''] = dates
      .replace(/<i>.*$/, '')
      .split(/\s*[–-]\s*/)
    const bullets = lines.filter((line) => /^[-*]\s/.test(line)).join('\n')

    entries.push({
      kind: 'Work',
      role: role.trim(),
      company,
      location,
      start: monthYearToDate(startText),
      end: monthYearToDate(endText),
      roleNote: note,
      linkToPortfolio: /<mention /.test(meta),
      order: entries.length + 1,
      bodyMarkdown: bullets
    })
  }

  const education = (sections.get('education') ?? '')
    .split('\n')
    .find((line) => line.includes('<b>'))
  if (education) {
    const [degreePart = '', schoolPart = ''] = education.split(/<br\s*\/?>/)
    const [school = '', when = ''] = schoolPart.split(/\s*\\\|\s*/)
    entries.push({
      kind: 'Education',
      role: strip(degreePart),
      company: school.trim(),
      location: '',
      end: monthYearToDate(when),
      linkToPortfolio: false,
      order: entries.length + 1,
      bodyMarkdown: ''
    })
  }

  return {
    title: strip(titlePart.replace(/^.*?(?=<b>)/, '')),
    phone: /\(\d{3}\)\s*\d{3}-\d{4}/.exec(contactPart)?.[0],
    email: /\[([^\]]+@[^\]]+)\]/.exec(contactPart)?.[1],
    summary,
    resumePdf: /<bookmark source="([^"]+)"/.exec(content)?.[1],
    skills,
    entries
  }
}
