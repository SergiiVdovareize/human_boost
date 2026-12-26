import { beforeEach, describe, expect, it, vi } from 'vitest'

import useSettingsStore, { applySettingsToDOM, DEFAULT_SETTINGS } from './useSettingsStore'

describe('useSettingsStore', () => {
  let localStore: Record<string, unknown>

  beforeEach(() => {
    localStore = {}
    document.body.className = ''
    useSettingsStore.setState({ settings: { ...DEFAULT_SETTINGS }, isLoaded: true })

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

  it('applies CSS disable classes to document.body according to settings', () => {
    applySettingsToDOM({
      ...DEFAULT_SETTINGS,
      showStudentStatuses: false,
      highlightMandatoryWorks: false,
    })

    expect(document.body.classList.contains('ha-disable-student-statuses')).toBe(true)
    expect(document.body.classList.contains('ha-disable-mandatory-works-highlight')).toBe(true)

    applySettingsToDOM({ ...DEFAULT_SETTINGS })
    expect(document.body.classList.contains('ha-disable-student-statuses')).toBe(false)
    expect(document.body.classList.contains('ha-disable-mandatory-works-highlight')).toBe(false)
  })

  it('updates and persists a single setting via updateSetting', async () => {
    await useSettingsStore.getState().updateSetting('highlightFamilyGrades', false)

    expect(useSettingsStore.getState().settings.highlightFamilyGrades).toBe(false)
    const saved = localStore.humanAutomator as { settings?: Record<string, unknown> }
    expect(saved.settings?.highlightFamilyGrades).toBe(false)
  })
})
