import { Badge, Group, Stack, Text } from '@mantine/core'

import type { SkillGroup } from '../../../../lib/notion/types'
import classes from './SkillGroups.module.scss'

export type SkillGroupsProps = {
  groups: Pick<SkillGroup, 'id' | 'group' | 'items'>[]
}

// Each group is a labelled row of chips; a group with no items is left out.
export function SkillGroups({ groups }: SkillGroupsProps) {
  return (
    <Stack gap='md'>
      {groups
        .filter(({ items }) => items.length > 0)
        .map(({ id, group, items }) => (
          <Stack key={id} gap={6}>
            <Text id={`skills-${id}`} fw={600} size='sm' c='dimmed'>
              {group}
            </Text>
            <Group
              component='ul'
              aria-labelledby={`skills-${id}`}
              gap={6}
              p={0}
              m={0}
              className={classes.chips}
            >
              {items.map((item) => (
                <Badge
                  key={item}
                  component='li'
                  variant='light'
                  size='lg'
                  tt='none'
                  fw={500}
                >
                  {item}
                </Badge>
              ))}
            </Group>
          </Stack>
        ))}
    </Stack>
  )
}
