import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ROTATION_STORAGE_KEY, countSessionStart, currentRotation } from '../rotation'

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('currentRotation — which turn of the pool this session is on (§6.8)', () => {
  it('starts the very first session at the top of the pool', () => {
    expect(currentRotation()).toBe(0)
  })

  it('stays at the top for the whole of that first session', () => {
    countSessionStart()

    expect(currentRotation()).toBe(0)
  })

  it('turns by one for the session after it', () => {
    countSessionStart()
    countSessionStart()

    expect(currentRotation()).toBe(1)
  })

  it('keeps counting across visits, because the count is on the device', () => {
    window.localStorage.setItem(ROTATION_STORAGE_KEY, '5')

    expect(currentRotation()).toBe(4)
  })

  it('reads anything unusable as a first session rather than as a problem', () => {
    window.localStorage.setItem(ROTATION_STORAGE_KEY, 'ㅋㅋ')

    expect(currentRotation()).toBe(0)
  })

  it('carries on with the top of the pool when storage is not available', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('private browsing')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('private browsing')
    })

    expect(() => countSessionStart()).not.toThrow()
    expect(currentRotation()).toBe(0)
  })
})
