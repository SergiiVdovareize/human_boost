import { beforeEach, describe, expect, it, vi } from 'vitest'

import useStudentStatusesStore, {
  generateStudentFallbackId,
  matchStudentName,
} from './useStudentStatusesStore'

describe('useStudentStatusesStore', () => {
  let localStore: Record<string, unknown>

  beforeEach(() => {
    localStore = {}
    useStudentStatusesStore.setState({
      classId: 0,
      statuses: {},
      allStatuses: {},
      nameToIdMap: {},
      idToNameMap: {},
      isLoaded: false,
    })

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

  it('matches exact names and surname + initial', () => {
    expect(matchStudentName('Голенко  Артемій', 'голенко артемій')).toBe(true)
    expect(matchStudentName('Вдоварейзе С.', 'Вдоварейзе Сергій')).toBe(true)
    expect(matchStudentName('Бабич Марія', 'Бабич Олена')).toBe(false)
  })

  it('updates current statuses when store classId was initially 0', async () => {
    await useStudentStatusesStore.getState().setStatusForClass(555, '101', 'family')

    const state = useStudentStatusesStore.getState()
    expect(state.classId).toBe(555)
    expect(state.statuses['101']).toBe('family')
    expect(state.getStatus('101')).toBe('family')
  })

  it('skips storage write in setStudentMappings when no fallback sid_* needs migration', async () => {
    const setSpy = chrome.storage.local.set as ReturnType<typeof vi.fn>
    await useStudentStatusesStore.getState().setStudentMappings([{ id: 42, name: 'Test User' }], 777)

    expect(setSpy).not.toHaveBeenCalled()
    expect(useStudentStatusesStore.getState().getStudentIdByName('Test User')).toBe('42')
  })

  it('migrates fallback sid_* status to server ID in setStudentMappings', async () => {
    const fallbackId = generateStudentFallbackId(777, 'Test User')
    useStudentStatusesStore.setState({
      classId: 777,
      statuses: { [fallbackId]: 'abroad' },
    })

    await useStudentStatusesStore.getState().setStudentMappings([{ id: 42, name: 'Test User' }], 777)

    const state = useStudentStatusesStore.getState()
    expect(state.statuses['42']).toBe('abroad')
    expect(state.statuses[fallbackId]).toBeUndefined()
  })
})
