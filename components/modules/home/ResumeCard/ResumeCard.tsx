import {
  Badge,
  Card,
  Container,
  Group,
  Stack,
  Text,
  Title
} from '@mantine/core'

import { resumePath } from '../../../../lib/notion/slug'
import { LinkButton } from '../../../shared/primitives/LinkButton'
import { SectionHeading } from '../../../shared/primitives/SectionHeading'

type ResumeCardProps = {
  title: string
  summary: string
  openToWork: boolean
}

export function ResumeCard({ title, summary, openToWork }: ResumeCardProps) {
  return (
    <Container size='lg' py='xl' component='section'>
      <Card withBorder padding='xl'>
        <Stack gap='md' align='flex-start'>
          <Group gap='md'>
            <SectionHeading>Resume</SectionHeading>
            {openToWork && <Badge color='ember'>Open to work</Badge>}
          </Group>
          {title && (
            <Title order={3} fz='xl'>
              {title}
            </Title>
          )}
          {summary && <Text c='dimmed'>{summary}</Text>}
          <LinkButton href={resumePath}>View resume →</LinkButton>
        </Stack>
      </Card>
    </Container>
  )
}
