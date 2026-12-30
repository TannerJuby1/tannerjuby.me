'use client'

import { ActionIcon, Box, Group, Image } from '@mantine/core'
import { useReducedMotion } from '@mantine/hooks'
import NextImage from 'next/image'
import { useEffect, useState, type FocusEvent, type ReactNode } from 'react'

import {
  nextSlide,
  shouldAutoAdvance,
  slideshowIntervalMs
} from '../../../../lib/home/slideshow'
import classes from './HeroSlideshow.module.scss'

export type HeroImage = { src: string; alt: string }

type HeroSlideshowProps = {
  images: HeroImage[]
  children: ReactNode
}

export function HeroSlideshow({ images, children }: HeroSlideshowProps) {
  const count = images.length
  const reducedMotion = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [userPaused, setUserPaused] = useState(false)
  const paused = userPaused || hovered || focused

  useEffect(() => {
    if (!shouldAutoAdvance({ count, paused, reducedMotion })) {
      return
    }

    const timer = setInterval(
      () => setIndex((current) => nextSlide(current, count)),
      slideshowIntervalMs
    )

    return () => clearInterval(timer)
    // `index` is a dependency so picking a slide restarts the interval
  }, [count, paused, reducedMotion, index])

  const active = count > 0 ? index % count : 0

  return (
    <Box
      pos='relative'
      className={classes.root}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event: FocusEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setFocused(false)
        }
      }}
    >
      {count > 0 && (
        <Box className={classes.slides}>
          {images.map((image, position) => (
            <Box
              key={image.src}
              className={classes.slide}
              data-active={position === active}
              aria-hidden={position === active ? undefined : true}
            >
              <Image
                component={NextImage}
                src={image.src}
                alt={image.alt}
                fill
                sizes='100vw'
                priority={position === 0}
                className={classes.image}
              />
            </Box>
          ))}
          <Box className={classes.overlay} />
        </Box>
      )}

      <Box pos='relative'>{children}</Box>

      {count > 1 && (
        <Group
          role='group'
          aria-label='Choose slide'
          pos='absolute'
          left={0}
          right={0}
          bottom='var(--mantine-spacing-md)'
          gap='xs'
          justify='center'
        >
          {images.map((image, position) => (
            <ActionIcon
              key={image.src}
              size={14}
              radius='xl'
              variant={position === active ? 'filled' : 'default'}
              aria-label={`Show slide ${position + 1} of ${count}`}
              aria-current={position === active ? 'true' : undefined}
              onClick={() => setIndex(position)}
            />
          ))}
        </Group>
      )}

      {count > 1 && (
        <ActionIcon
          variant='default'
          radius='xl'
          pos='absolute'
          right='var(--mantine-spacing-md)'
          bottom='var(--mantine-spacing-md)'
          aria-label={userPaused ? 'Play slideshow' : 'Pause slideshow'}
          onClick={() => setUserPaused((value) => !value)}
        >
          {userPaused ? '▶' : '❚❚'}
        </ActionIcon>
      )}
    </Box>
  )
}
