// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import '@/presentation/i18n/config'
import { UpdateBanner } from '@/presentation/components/features/pwa/UpdateBanner'
import { STALE_CLIENT_EVENT } from '@/shared/utils/staleClient'
import { serviceWorker } from '../../../../support/pwaRegister'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

it('looks for a new build every minute, and asks to update only once this one is too old to save', () => {
  const view = render(<UpdateBanner />)
  act(() => void vi.advanceTimersByTime(120_000))
  expect(serviceWorker.checks).toBe(2)
  expect(screen.queryByRole('alert')).toBeNull()

  act(() => void window.dispatchEvent(new Event(STALE_CLIENT_EVENT)))
  fireEvent.click(screen.getByRole('button', { name: 'Update now' }))
  expect(serviceWorker.reloads).toBe(1)

  view.unmount()
  vi.advanceTimersByTime(120_000)
  expect(serviceWorker.checks).toBe(2)
})
