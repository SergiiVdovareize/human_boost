import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useMandatoryGradeModalStore } from './useMandatoryGradeModalStore'

describe('useMandatoryGradeModalStore', () => {
  let localStore: Record<string, unknown>

  beforeEach(() => {
    localStore = {}
    window.history.pushState({}, '', '/gradebook/321')
    useMandatoryGradeModalStore.setState({
      isOpen: false,
      classId: 0,
      excludedByClass: {},
      excludedStudentNames: [],
      eligibleStudentNames: [],
      grade: 4,
    })

    vi.stubGlobal('chrome', {
      storage: {
        local: {
          get: vi.fn((_keys: string[], cb?: (res: Record<string, unknown>) => void) => {
            cb?.(localStore)
            return Promise.resolve(localStore)
          }),
          set: vi.fn((payload: Record<string, unknown>) => {
            Object.assign(localStore, payload)
            return Promise.resolve()
          }),
        },
      },
    })
  })

  it('persists excluded student names per classId', () => {
    const dummyBlock = document.createElement('div')
    useMandatoryGradeModalStore.getState().openModal({
      lessonTopic: 'Тема 1',
      lessonDateText: '12 листопада',
      lessonBlock: dummyBlock,
      colIndexStart: 0,
      colIndexEnd: 2,
      taskColIndex: 2,
      lessonColIndex: 1,
      eligibleStudentNames: ['Учень А', 'Учень Б'],
    })

    useMandatoryGradeModalStore.getState().toggleStudentExcluded('Учень Б')

    const state = useMandatoryGradeModalStore.getState()
    expect(state.excludedStudentNames).toEqual(['Учень Б'])
    expect(localStore.ha_mandatory_excluded_students).toEqual({
      '321': ['Учень Б'],
    })

    // Toggling again removes exclusion
    useMandatoryGradeModalStore.getState().toggleStudentExcluded('Учень Б')
    expect(useMandatoryGradeModalStore.getState().excludedStudentNames).toEqual([])
  })
})
