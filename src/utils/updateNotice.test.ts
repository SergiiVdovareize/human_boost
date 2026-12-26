import { beforeEach, describe, expect, it, vi } from 'vitest'

import { checkAndShowUpdateNotice } from './updateNotice'

describe('updateNotice', () => {
  let localStore: Record<string, unknown>

  beforeEach(() => {
    localStore = {}
    document.body.innerHTML = ''

    vi.stubGlobal('chrome', {
      storage: {
        local: {
          get: vi.fn(async (key: string) => ({ [key]: localStore[key] })),
          set: vi.fn(async (payload: Record<string, unknown>) => {
            Object.assign(localStore, payload)
          }),
        },
      },
    })
  })

  it('records initial version without showing update toast', async () => {
    await checkAndShowUpdateNotice('1.19.17')
    expect(localStore.ha_last_seen_version).toBe('1.19.17')
    expect(document.getElementById('ha-update-toast')).toBeNull()
  })

  it('shows update toast when upgrading from previous version', async () => {
    localStore.ha_last_seen_version = '1.19.16'
    await checkAndShowUpdateNotice('1.19.17')

    expect(localStore.ha_last_seen_version).toBe('1.19.17')
    const toast = document.getElementById('ha-update-toast')
    expect(toast).not.toBeNull()
    expect(toast?.textContent).toContain('Human Boost оновлено')
    expect(toast?.textContent).toContain('v1.19.16 → v1.19.17')
  })

  it('does not show toast when version has not changed', async () => {
    localStore.ha_last_seen_version = '1.19.17'
    await checkAndShowUpdateNotice('1.19.17')
    expect(document.getElementById('ha-update-toast')).toBeNull()
  })
})
