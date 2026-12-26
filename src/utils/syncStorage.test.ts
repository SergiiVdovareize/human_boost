import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getStoredExtensionData, updateStoredExtensionData } from './syncStorage'

describe('syncStorage', () => {
  let syncStore: Record<string, unknown>
  let localStore: Record<string, unknown>

  beforeEach(() => {
    syncStore = {}
    localStore = {}

    vi.stubGlobal('chrome', {
      storage: {
        sync: {
          get: vi.fn(async (key: string) => ({ [key]: syncStore[key] })),
          set: vi.fn(async (payload: Record<string, unknown>) => {
            Object.assign(syncStore, payload)
          }),
        },
        local: {
          get: vi.fn(async (key: string) => ({ [key]: localStore[key] })),
          set: vi.fn(async (payload: Record<string, unknown>) => {
            Object.assign(localStore, payload)
          }),
        },
      },
    })
  })

  it('prefers localData when local _updatedAt is newer than syncData', async () => {
    syncStore.humanAutomator = {
      _updatedAt: 1000,
      studentStatuses: { '123': { '1': 'abroad' } },
    }
    localStore.humanAutomator = {
      _updatedAt: 2000,
      studentStatuses: { '123': { '1': 'standard' } },
    }

    const data = await getStoredExtensionData()
    expect(data.studentStatuses?.['123']?.['1']).toBe('standard')
  })

  it('strips studentNameMappings from chrome.storage.sync payload and sets _updatedAt', async () => {
    await updateStoredExtensionData((prev) => ({
      ...prev,
      studentStatuses: { '123': { '1': 'family' } },
      studentNameMappings: { '123': { 'Test Student': '1' } },
    }))

    const syncSaved = syncStore.humanAutomator as Record<string, unknown>
    const localSaved = localStore.humanAutomator as Record<string, unknown>

    expect(syncSaved.studentNameMappings).toBeUndefined()
    expect(typeof syncSaved._updatedAt).toBe('number')
    expect(localSaved.studentStatuses).toEqual({ '123': { '1': 'family' } })
  })
})
