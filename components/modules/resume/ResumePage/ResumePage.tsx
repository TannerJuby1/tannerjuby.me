import {
  Anchor,
  Avatar,
  Button,
  Container,
  Grid,
  GridCol,
  Stack,
  Text,
  Title
} from '@mantine/core'
import NextImage from 'next/image'

import type { Block } from '../../../../lib/notion/blocks'
import type { ResumeEntry } from '../../../../lib/notion/types'
import { safeHttpsUrl } from '../../../../lib/safe-url'
import { SectionHeading } from '../../../shared/primitives/SectionHeading'
import { ResumeEntryItem } from '../ResumeEntryItem'
import { SkillGroups, type SkillGroupsProps } from '../SkillGroups'

type EntryWithBody = { entry: ResumeEntry; blocks: Block[] }

type ResumePageProps = {
  name: string
  title: string
  summary: string
  phone?: string
  email?: string
  github?: string
  linkedin?: string
  pdfUrl?: string
  avatar?: { src: string; alt: string }
  skillGroups: SkillGroupsProps['groups']
  work: EntryWithBody[]
  education: EntryWithBody[]
}

const avatarSize = 120

// Links typed into Notion open in a new tab, never with the opener.
const externalProps = { target: '_blank', rel: 'noopener noreferrer' } as const

export function ResumePage({
  name,
  title,
  summary,
  phone,
  email,
  github,
  linkedin,
  pdfUrl,
  avatar,
  skillGroups,
  work,
  education
}: ResumePageProps) {
  const pdf = safeHttpsUrl(pdfUrl)
  const githubUrl = safeHttpsUrl(github)
  const linkedinUrl = safeHttpsUrl(linkedin)
  const hasSkills = skillGroups.some(({ items }) => items.length > 0)

  return (
    <Container size='lg' py='xl'>
      <Grid gap='xl'>
        <GridCol span={{ base: 12, md: 4 }}>
          <Stack gap='md' component='aside'>
            {avatar ? (
              <Avatar size={avatarSize} radius='xl'>
                <NextImage
                  src={avatar.src}
                  alt={avatar.alt}
                  width={avatarSize * 2}
                  height={avatarSize * 2}
                  sizes={`${avatarSize}px`}
                />
              </Avatar>
            ) : (
              <Avatar size={avatarSize} radius='xl' color='mint'>
                TJ
              </Avatar>
            )}
            <Stack gap={4}>
              <Title order={1}>{name}</Title>
              {title && <Text c='dimmed'>{title}</Text>}
            </Stack>
            <Stack gap={4} ff='monospace' fz='sm'>
              {phone && <Text inherit>{phone}</Text>}
              {email && (
                <Anchor href={`mailto:${email}`} inherit>
                  {email}
                </Anchor>
              )}
              {githubUrl && (
                <Anchor href={githubUrl} inherit {...externalProps}>
                  GitHub
                </Anchor>
              )}
              {linkedinUrl && (
                <Anchor href={linkedinUrl} inherit {...externalProps}>
                  LinkedIn
                </Anchor>
              )}
            </Stack>
            {pdf && (
              <Button
                component='a'
                href={pdf}
                {...externalProps}
                w='fit-content'
              >
                Download PDF
              </Button>
            )}
          </Stack>
        </GridCol>

        <GridCol span={{ base: 12, md: 8 }}>
          <Stack gap='xl'>
            {summary && (
              <Stack gap='sm' component='section'>
                <SectionHeading>Profile</SectionHeading>
                <Text>{summary}</Text>
              </Stack>
            )}
            {hasSkills && (
              <Stack gap='sm' component='section'>
                <SectionHeading>Skills</SectionHeading>
                <SkillGroups groups={skillGroups} />
              </Stack>
            )}
            {work.length > 0 && (
              <Stack gap='md' component='section'>
                <SectionHeading>Experience</SectionHeading>
                {work.map(({ entry, blocks }) => (
                  <ResumeEntryItem
                    key={entry.id}
                    entry={entry}
                    blocks={blocks}
                  />
                ))}
              </Stack>
            )}
            {education.length > 0 && (
              <Stack gap='md' component='section'>
                <SectionHeading>Education</SectionHeading>
                {education.map(({ entry, blocks }) => (
                  <ResumeEntryItem
                    key={entry.id}
                    entry={entry}
                    blocks={blocks}
                  />
                ))}
              </Stack>
            )}
          </Stack>
        </GridCol>
      </Grid>
    </Container>
  )
}
