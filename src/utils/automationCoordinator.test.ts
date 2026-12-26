import { beforeEach, describe, expect, it } from 'vitest'

import { useCopyGradesStore } from '@/stores/useCopyGradesStore'
import { useMandatoryGradeModalStore } from '@/stores/useMandatoryGradeModalStore'
import { stopAndCloseAllAutomations } from './automationCoordinator'

describe('automationCoordinator', () => {
  beforeEach(() => {
    useCopyGradesStore.setState({ isOpen: false, isProcessing: false, isStopping: false })
    useMandatoryGradeModalStore.setState({ isOpen: false, isProcessing: false, isStopping: false })
  })

  it('closes mandatory modal when copy_grades opens', () => {
    const dummyBlock = document.createElement('div')
    useMandatoryGradeModalStore.getState().openModal({
      lessonTopic: 'Контрольна робота',
      lessonDateText: '10 листопада',
      lessonBlock: dummyBlock,
      colIndexStart: 0,
      colIndexEnd: 2,
      taskColIndex: 2,
      lessonColIndex: 1,
      eligibleStudentNames: ['Учень А'],
    })
    expect(useMandatoryGradeModalStore.getState().isOpen).toBe(true)

    useCopyGradesStore.getState().openModal()
    expect(useCopyGradesStore.getState().isOpen).toBe(true)
    expect(useMandatoryGradeModalStore.getState().isOpen).toBe(false)
  })

  it('closes all active automations when called without exception', () => {
    useCopyGradesStore.getState().openModal()
    expect(useCopyGradesStore.getState().isOpen).toBe(true)

    stopAndCloseAllAutomations()
    expect(useCopyGradesStore.getState().isOpen).toBe(false)
  })
})
