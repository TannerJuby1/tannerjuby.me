'use client'

import { Group, Switch, Text } from '@mantine/core'
import { useEffect, useRef, useState } from 'react'

import {
  createWakeLock,
  type WakeLock,
  type WakeLockState
} from '../../../../lib/recipes/wake-lock'

const messages = {
  off: '',
  on: 'Screen will stay awake',
  waiting: 'Screen will stay awake when you come back to this tab',
  error: "Couldn't keep the screen awake. Turn cook mode off and on to retry.",
  unsupported:
    "Cook mode isn't available in this browser or on this connection (it needs a secure https page and a browser that can keep the screen awake)."
} satisfies Record<WakeLockState, string>

export function CookMode() {
  const lock = useRef<WakeLock | undefined>(undefined)
  const [wanted, setWanted] = useState(false)
  const [state, setState] = useState<WakeLockState>('off')

  // The browser APIs are read here, after mount, so the server render and the
  // first client render agree.
  useEffect(() => {
    const controller = createWakeLock({
      navigator,
      visibility: document,
      isSecureContext: window.isSecureContext,
      onChange: setState
    })
    lock.current = controller
    setState(controller.state)

    return () => {
      controller.destroy()
      lock.current = undefined
    }
  }, [])

  return (
    <Group gap='md'>
      <Switch
        label='Cook mode'
        checked={wanted && state !== 'unsupported'}
        disabled={state === 'unsupported'}
        onChange={(event) => {
          const checked = event.currentTarget.checked
          setWanted(checked)
          void (checked ? lock.current?.enable() : lock.current?.disable())
        }}
      />
      <Text
        role='status'
        aria-live='polite'
        fz='sm'
        c={
          state === 'error'
            ? 'red'
            : state === 'unsupported'
              ? 'dimmed'
              : 'mint'
        }
      >
        {messages[state]}
      </Text>
    </Group>
  )
}
