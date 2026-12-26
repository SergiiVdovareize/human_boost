import { beforeEach, describe, expect, it } from 'vitest'

import { cellAbsent, getClassId, isGradebookPage, rating } from './gradebook'

describe('gradebook utils', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    window.history.pushState({}, '', '/')
  })

  it('extracts classId from gradebook, grade-book, and journal URLs', () => {
    window.history.pushState({}, '', '/gradebook/12345')
    expect(getClassId()).toBe(12345)

    window.history.pushState({}, '', '/grade-book/67890')
    expect(getClassId()).toBe(67890)

    window.history.pushState({}, '', '/journal/11122')
    expect(getClassId()).toBe(11122)
  })

  it('returns 0 when not on a gradebook page', () => {
    window.history.pushState({}, '', '/lesson/99999')
    expect(isGradebookPage()).toBe(false)
    expect(getClassId()).toBe(0)
  })

  it('detects gradebook page from DOM container even without URL match', () => {
    window.history.pushState({}, '', '/custom/54321')
    document.body.innerHTML = '<div class="gradebook-container"></div>'
    expect(isGradebookPage()).toBe(true)
    expect(getClassId()).toBe(54321)
  })

  it('reads numeric rating and absence mark from cell DOM', () => {
    const cell = document.createElement('div')
    cell.innerHTML = '<div class="badge__item--no-border"> 11 </div>'
    expect(rating(cell)).toBe(11)
    expect(cellAbsent(cell)).toBeNull()

    const absentCell = document.createElement('div')
    absentCell.innerHTML = '<span class="pseudo-button--color-red"></span>'
    expect(cellAbsent(absentCell)).not.toBeNull()
  })
})
