import { create } from 'zustand'

import { MAX_MANDATORY_GRADE, MIN_MANDATORY_GRADE } from '@/constants/config'
import { registerAutomationCloser, stopAndCloseAllAutomations } from '@/utils/automationCoordinator'
import { clearColumnHighlight } from '@/utils/columnContourHighlight'
import { normalizeStudentName } from '@/utils/formatters'
import { getClassId } from '@/utils/gradebook'
import { clearMandatoryTargetHighlight } from '@/utils/mandatoryGradeAutomation'

const STORAGE_KEY = 'ha_last_mandatory_grade'
const EXCLUDED_STORAGE_KEY = 'ha_mandatory_excluded_students'

export interface OpenMandatoryModalParams {
  lessonTopic: string
  lessonDateText: string
  lessonBlock: HTMLElement
  colIndexStart: number
  colIndexEnd: number
  taskColIndex: number | null
  lessonColIndex: number | null
  eligibleStudentNames: string[]
  isMandatory?: boolean
  primaryColTitle?: string
  secondaryColTitle?: string | null
}

interface MandatoryGradeModalState {
  isOpen: boolean
  lessonTopic: string
  lessonDateText: string
  lessonBlock: HTMLElement | null
  colIndexStart: number | null
  colIndexEnd: number | null
  taskColIndex: number | null
  lessonColIndex: number | null
  eligibleStudentNames: string[]
  isMandatory: boolean
  primaryColTitle: string
  secondaryColTitle: string | null
  includeLessonCol: boolean
  grade: number
  classId: number
  excludedByClass: Record<string, string[]>
  excludedStudentNames: string[]
  isProcessing: boolean
  isStopping: boolean
  currentProgress: number
  totalProgress: number
  openModal: (data: OpenMandatoryModalParams) => void
  closeModal: () => void
  setIncludeLessonCol: (include: boolean) => void
  setGrade: (grade: number) => void
  toggleStudentExcluded: (studentName: string) => void
  setIsProcessing: (isProcessing: boolean) => void
  setProgress: (current: number, total: number) => void
  requestStop: () => void
}

export const useMandatoryGradeModalStore = create<MandatoryGradeModalState>((set, get) => ({
  isOpen: false,
  lessonTopic: '',
  lessonDateText: '',
  lessonBlock: null,
  colIndexStart: null,
  colIndexEnd: null,
  taskColIndex: null,
  lessonColIndex: null,
  eligibleStudentNames: [],
  isMandatory: false,
  primaryColTitle: 'Завдання',
  secondaryColTitle: 'Заняття',
  includeLessonCol: false,
  grade: 4, // Default is 4 as requested
  classId: 0,
  excludedByClass: {},
  excludedStudentNames: [],
  isProcessing: false,
  isStopping: false,
  currentProgress: 0,
  totalProgress: 0,
  openModal: (data) => {
    // 1. Close and reset any other active automation action
    stopAndCloseAllAutomations('mandatory_grades')

    const currentGrade =
      get().grade >= MIN_MANDATORY_GRADE && get().grade <= MAX_MANDATORY_GRADE ? get().grade : 4
    const isMandatory = data.isMandatory ?? false
    const primaryColTitle = data.primaryColTitle ?? (isMandatory ? 'Завдання' : 'Заняття')
    const secondaryColTitle = data.secondaryColTitle ?? null
    const classId = getClassId()
    const excludedByClass = get().excludedByClass
    const excludedStudentNames = classId ? excludedByClass[String(classId)] || [] : []

    set({
      isOpen: true,
      isStopping: false,
      lessonTopic: data.lessonTopic,
      lessonDateText: data.lessonDateText,
      lessonBlock: data.lessonBlock,
      colIndexStart: data.colIndexStart,
      colIndexEnd: data.colIndexEnd,
      taskColIndex: data.taskColIndex,
      lessonColIndex: data.lessonColIndex,
      eligibleStudentNames: data.eligibleStudentNames,
      isMandatory,
      primaryColTitle,
      secondaryColTitle,
      includeLessonCol: false,
      grade: currentGrade,
      classId,
      excludedStudentNames,
      isProcessing: false,
      currentProgress: 0,
      totalProgress: 0,
    })

    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      try {
        chrome.storage.local.get([STORAGE_KEY, EXCLUDED_STORAGE_KEY], (res) => {
          const updates: Partial<MandatoryGradeModalState> = {}
          if (res?.[STORAGE_KEY]) {
            const saved = Number(res[STORAGE_KEY])
            if (saved >= MIN_MANDATORY_GRADE && saved <= MAX_MANDATORY_GRADE) {
              updates.grade = saved
            }
          }
          if (res?.[EXCLUDED_STORAGE_KEY] && typeof res[EXCLUDED_STORAGE_KEY] === 'object') {
            const map = res[EXCLUDED_STORAGE_KEY] as Record<string, string[]>
            updates.excludedByClass = map
            if (classId) {
              updates.excludedStudentNames = map[String(classId)] || []
            }
          }
          if (Object.keys(updates).length > 0) {
            set(updates)
          }
        })
      } catch {
        // ignore
      }
    }
  },
  closeModal: () =>
    set({
      isOpen: false,
      isStopping: true,
      lessonBlock: null,
      colIndexStart: null,
      colIndexEnd: null,
      taskColIndex: null,
      lessonColIndex: null,
      eligibleStudentNames: [],
      isMandatory: false,
      primaryColTitle: 'Завдання',
      secondaryColTitle: null,
      includeLessonCol: false,
      isProcessing: false,
      currentProgress: 0,
      totalProgress: 0,
    }),
  setIncludeLessonCol: (include) => set({ includeLessonCol: include }),
  setGrade: (grade) => {
    set({ grade })
    try {
      if (typeof chrome !== 'undefined' && chrome.storage?.local) {
        chrome.storage.local.set({ [STORAGE_KEY]: grade })
      }
    } catch {
      // ignore storage error
    }
  },
  toggleStudentExcluded: (studentName) => {
    const normalized = normalizeStudentName(studentName)
    if (!normalized) return

    const classId = get().classId || getClassId()
    const currentExcluded = get().excludedStudentNames
    const exists = currentExcluded.some((n) => normalizeStudentName(n) === normalized)
    const nextExcluded = exists
      ? currentExcluded.filter((n) => normalizeStudentName(n) !== normalized)
      : [...currentExcluded, normalized]

    const nextByClass = {
      ...get().excludedByClass,
      ...(classId ? { [String(classId)]: nextExcluded } : {}),
    }

    set({
      excludedStudentNames: nextExcluded,
      excludedByClass: nextByClass,
    })

    if (classId) {
      try {
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
          chrome.storage.local.set({ [EXCLUDED_STORAGE_KEY]: nextByClass })
        }
      } catch {
        // ignore storage error
      }
    }
  },
  setIsProcessing: (isProcessing) => set({ isProcessing }),
  setProgress: (current, total) =>
    set({
      currentProgress: current,
      totalProgress: total,
    }),
  requestStop: () => set({ isStopping: true }),
}))

registerAutomationCloser('mandatory_grades', () => {
  const state = useMandatoryGradeModalStore.getState()
  if (state.isOpen || state.isProcessing) {
    state.closeModal()
  }
  clearMandatoryTargetHighlight()
  clearColumnHighlight()
})

// Load last persisted grade & excluded students from storage on initialization
if (typeof chrome !== 'undefined' && chrome.storage?.local) {
  try {
    chrome.storage.local.get([STORAGE_KEY, EXCLUDED_STORAGE_KEY], (res) => {
      const updates: Partial<MandatoryGradeModalState> = {}
      if (res?.[STORAGE_KEY]) {
        const saved = Number(res[STORAGE_KEY])
        if (saved >= MIN_MANDATORY_GRADE && saved <= MAX_MANDATORY_GRADE) {
          updates.grade = saved
        }
      }
      if (res?.[EXCLUDED_STORAGE_KEY] && typeof res[EXCLUDED_STORAGE_KEY] === 'object') {
        updates.excludedByClass = res[EXCLUDED_STORAGE_KEY] as Record<string, string[]>
      }
      if (Object.keys(updates).length > 0) {
        useMandatoryGradeModalStore.setState(updates)
      }
    })
  } catch {
    // ignore
  }
}
