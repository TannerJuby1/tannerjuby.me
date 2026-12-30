import type { Metadata } from 'next'

import { ResumePage } from '@/components/modules/resume/ResumePage'
import { TopoBackground } from '@/components/shared/primitives/TopoBackground'
import { author } from '@/lib/config'
import {
  getResumeEntries,
  getResumeEntryBody,
  getSiteSettings,
  getSkillGroups
} from '@/lib/notion/data'
import { buildPageMetadata } from '@/lib/metadata/metadata'
import { resumePath } from '@/lib/notion/slug'
import { splitEntries } from '@/lib/resume/resume'

// One hour, like the cached Notion reads. Must be a literal for Next to read it.
export const revalidate = 3600
export const maxDuration = 60

export const metadata: Metadata = buildPageMetadata({
  title: 'Resume',
  description: `${author}'s work history, education and skills.`,
  path: resumePath
})

export default async function ResumeRoute() {
  const [settings, entries, skillGroups] = await Promise.all([
    getSiteSettings(),
    getResumeEntries(),
    getSkillGroups()
  ])
  const { work, education } = splitEntries(entries)
  // The bullets are each work entry's page body; an entry with none shows none.
  const withBodies = await Promise.all(
    work.map(async (entry) => ({
      entry,
      blocks: await getResumeEntryBody(entry.id)
    }))
  )

  return (
    <>
      <TopoBackground page='resume' />
      <ResumePage
        name={author}
        title={settings.title}
        summary={settings.summary}
        phone={settings.phone}
        email={settings.email}
        github={settings.github}
        linkedin={settings.linkedin}
        pdfUrl={settings.resumePdf}
        avatar={
          settings.avatar && {
            src: '/media/site/avatar',
            alt: `Portrait of ${author}`
          }
        }
        skillGroups={skillGroups}
        work={withBodies}
        education={education.map((entry) => ({ entry, blocks: [] }))}
      />
    </>
  )
}
