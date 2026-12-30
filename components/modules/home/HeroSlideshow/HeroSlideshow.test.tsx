import { readFileSync } from 'node:fs'

import { act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  render,
  screen,
  userEvent,
  within
} from '../../../../test-utils/render'
import { HeroSlideshow } from './HeroSlideshow'

const images = [
  { src: '/a.jpg', alt: 'Lake' },
  { src: '/b.jpg', alt: 'Ridge' },
  { src: '/c.jpg', alt: 'Summit' }
]

const activeSlides = () =>
  screen
    .queryAllByRole('img', { hidden: true })
    .filter((img) => img.closest('[data-active="true"]'))
    .map((img) => img.getAttribute('alt'))

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

function setReducedMotion(matches: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: matches && query.includes('prefers-reduced-motion'),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false
  })) as typeof window.matchMedia
}

describe('HeroSlideshow', () => {
  // only the slideshow's interval is faked; user-event and Testing Library still need real timeouts
  beforeEach(() =>
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
  )

  afterEach(() => {
    vi.useRealTimers()
    setReducedMotion(false)
  })

  it('shows no image and no pause control without images', () => {
    render(<HeroSlideshow images={[]}>Hello</HeroSlideshow>)

    expect(screen.queryAllByRole('img', { hidden: true })).toHaveLength(0)
    expect(
      screen.queryByRole('button', { name: /slideshow/i })
    ).not.toBeInTheDocument()
    expect(screen.getByText('Hello')).toBeVisible()
  })

  it('shows one static image with no pause control for a single image', () => {
    render(<HeroSlideshow images={images.slice(0, 1)}>Hello</HeroSlideshow>)

    expect(screen.getAllByRole('img', { hidden: true })).toHaveLength(1)
    expect(
      screen.queryByRole('button', { name: /slideshow/i })
    ).not.toBeInTheDocument()
  })

  it('loads all three images and moves to the next about every 6 seconds', () => {
    render(<HeroSlideshow images={images}>Hello</HeroSlideshow>)

    expect(screen.getAllByRole('img', { hidden: true })).toHaveLength(3)
    expect(activeSlides()).toEqual(['Lake'])

    advance(6000)
    expect(activeSlides()).toEqual(['Ridge'])

    advance(12000)
    expect(activeSlides()).toEqual(['Lake'])
  })

  it('stops while the pointer is over it and resumes after', async () => {
    const user = userEvent.setup({ delay: null })

    render(<HeroSlideshow images={images}>Hello</HeroSlideshow>)

    await user.hover(screen.getByText('Hello'))
    advance(20000)
    expect(activeSlides()).toEqual(['Lake'])

    await user.unhover(screen.getByText('Hello'))
    advance(6000)
    expect(activeSlides()).toEqual(['Ridge'])
  })

  it('stops while a control inside has keyboard focus', async () => {
    const user = userEvent.setup({ delay: null })

    render(<HeroSlideshow images={images}>Hello</HeroSlideshow>)

    await user.tab()
    expect(
      screen.getByRole('button', { name: 'Show slide 1 of 3' })
    ).toHaveFocus()

    advance(20000)
    expect(activeSlides()).toEqual(['Lake'])
  })

  it('stops and starts from the pause control', async () => {
    const user = userEvent.setup({ delay: null })

    render(<HeroSlideshow images={images}>Hello</HeroSlideshow>)

    await user.click(screen.getByRole('button', { name: 'Pause slideshow' }))
    await user.unhover(screen.getByRole('button', { name: 'Play slideshow' }))
    await user.tab()
    advance(20000)
    expect(activeSlides()).toEqual(['Lake'])

    await user.click(screen.getByRole('button', { name: 'Play slideshow' }))
    await user.unhover(screen.getByRole('button', { name: 'Pause slideshow' }))
    await user.tab()
    advance(6000)
    expect(activeSlides()).toEqual(['Ridge'])
  })

  it('does not advance by itself under reduced motion', () => {
    setReducedMotion(true)
    render(<HeroSlideshow images={images}>Hello</HeroSlideshow>)

    advance(30000)

    expect(activeSlides()).toEqual(['Lake'])
  })

  it('shows no slide indicators for 0 or 1 images', () => {
    const { unmount } = render(<HeroSlideshow images={[]}>Hello</HeroSlideshow>)
    expect(
      screen.queryByRole('group', { name: 'Choose slide' })
    ).not.toBeInTheDocument()
    unmount()

    render(<HeroSlideshow images={images.slice(0, 1)}>Hello</HeroSlideshow>)
    expect(
      screen.queryByRole('group', { name: 'Choose slide' })
    ).not.toBeInTheDocument()
  })

  it('shows one indicator per image with the first marked current', () => {
    render(<HeroSlideshow images={images}>Hello</HeroSlideshow>)

    const group = screen.getByRole('group', { name: 'Choose slide' })
    const dots = within(group).getAllByRole('button')

    expect(dots.map((dot) => dot.getAttribute('aria-label'))).toEqual([
      'Show slide 1 of 3',
      'Show slide 2 of 3',
      'Show slide 3 of 3'
    ])
    expect(dots[0]).toHaveAttribute('aria-current', 'true')
    expect(dots[1]).not.toHaveAttribute('aria-current')
    expect(dots[2]).not.toHaveAttribute('aria-current')
  })

  it('goes to the slide whose indicator is clicked', async () => {
    const user = userEvent.setup({ delay: null })

    render(<HeroSlideshow images={images}>Hello</HeroSlideshow>)

    await user.click(screen.getByRole('button', { name: 'Show slide 3 of 3' }))

    expect(activeSlides()).toEqual(['Summit'])
    expect(
      screen.getByRole('button', { name: 'Show slide 3 of 3' })
    ).toHaveAttribute('aria-current', 'true')
    expect(
      screen.getByRole('button', { name: 'Show slide 1 of 3' })
    ).not.toHaveAttribute('aria-current')
  })

  it('waits a full interval after a pick before advancing again', async () => {
    const user = userEvent.setup({ delay: null })

    render(<HeroSlideshow images={images}>Hello</HeroSlideshow>)

    advance(5000)
    await user.click(screen.getByRole('button', { name: 'Show slide 2 of 3' }))
    await user.unhover(
      screen.getByRole('button', { name: 'Show slide 2 of 3' })
    )
    // leave the controls: dot 3, then the pause button, then out of the hero
    await user.tab()
    await user.tab()
    await user.tab()
    // The pick came 5 s into the first interval (old deadline at 6 s), and the
    // controls were left at the same instant, so the new deadline is 6 s from now.
    // 5 s on, the old deadline has passed and the picked slide must still be up.
    advance(5000)
    expect(activeSlides()).toEqual(['Ridge'])

    // just before the new deadline: still the picked slide
    advance(999)
    expect(activeSlides()).toEqual(['Ridge'])

    // at the new deadline: exactly one step forward, not two
    advance(1)
    expect(activeSlides()).toEqual(['Summit'])

    // and the next step is a full interval later, so no second interval is running
    advance(5999)
    expect(activeSlides()).toEqual(['Summit'])
    advance(1)
    expect(activeSlides()).toEqual(['Lake'])
  })
})

describe('HeroSlideshow styles', () => {
  it('shows the active slide at the shared photo opacity, from one variable', () => {
    const scss = readFileSync(
      'components/modules/home/HeroSlideshow/HeroSlideshow.module.scss',
      'utf8'
    )

    expect(scss).toMatch(
      /data-active='true'\]\s*\{[^}]*opacity:\s*var\(--photo-opacity\)/
    )
    expect(scss).not.toMatch(/opacity:\s*0\.\d+/)
  })
})
