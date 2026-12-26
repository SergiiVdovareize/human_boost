import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getCurrentUserId, mergeStudentStatuses } from './serverSync'

describe('serverSync', () => {
  beforeEach(() => {
    document.documentElement.removeAttribute('data-ha-user-id')
    vi.stubGlobal('chrome', {
      storage: {
        local: {
          get: vi.fn(async () => ({})),
          set: vi.fn(async () => undefined),
        },
      },
    })
  })

  it('merges local and remote studentStatuses across classes', () => {
    const merged = mergeStudentStatuses(
      { '100': { '1': 'standard', '2': 'family' } },
      { '100': { '2': 'abroad', '3': 'withdrawn' }, '200': { '4': 'family' } }
    )

    expect(merged).toEqual({
      '100': { '1': 'standard', '2': 'abroad', '3': 'withdrawn' },
      '200': { '4': 'family' },
    })
  })

  it('reads current userId from data-ha-user-id attribute and caches it', async () => {
    document.documentElement.setAttribute('data-ha-user-id', '987654')
    const uid = await getCurrentUserId()
    expect(uid).toBe('987654')
    expect(chrome.storage.local.set).toHaveBeenCalledWith({ ha_cached_user_id: '987654' })
  })
})
