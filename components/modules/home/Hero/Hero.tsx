import { Avatar, Group, Stack, Text, Title } from '@mantine/core'
import NextImage from 'next/image'

import { PageContainer } from '../../../shared/primitives/PageContainer'
import { HeroSlideshow, type HeroImage } from '../HeroSlideshow'

type HeroProps = {
  headline: string
  subheadline: string
  location: string
  currently: string
  avatar?: HeroImage
  images: HeroImage[]
}

const avatarSize = 54

export function Hero({
  headline,
  subheadline,
  location,
  currently,
  avatar,
  images
}: HeroProps) {
  return (
    <HeroSlideshow images={images}>
      <PageContainer py={{ base: 70, sm: 120 }}>
        <Stack gap='lg' maw={720}>
          <Title order={1} fz={{ base: 40, sm: 64 }} lh={1.08}>
            {headline}
          </Title>
          {subheadline && (
            <Text size='xl' c='dimmed' maw={560}>
              {subheadline}
            </Text>
          )}
          <Group gap='md' mt='lg' wrap='nowrap' ff='monospace'>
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
              <Avatar size={avatarSize} color='mint'>
                TJ
              </Avatar>
            )}
            <Stack gap={2}>
              {location && (
                <Text size='sm' c='dimmed' ff='monospace'>
                  {location}
                </Text>
              )}
              {currently && (
                <Group gap='xs'>
                  <Text
                    size='sm'
                    c='var(--mantine-primary-color-filled)'
                    ff='monospace'
                  >
                    Currently
                  </Text>
                  <Text size='sm' c='dimmed' ff='monospace'>
                    {currently}
                  </Text>
                </Group>
              )}
            </Stack>
          </Group>
        </Stack>
      </PageContainer>
    </HeroSlideshow>
  )
}
