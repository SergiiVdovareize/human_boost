import { describe, expect, it } from 'vitest'

import {
  getCellAttendanceConflict,
  hasActualGrade,
  isAllowedFamilyColumnTitle,
  isCellHistoryDot,
  MANDATORY_ASSESSMENT_REGEX,
  parseLessonDate,
} from './gradebookRules'

describe('gradebookRules', () => {
  it('identifies history dots as empty rather than grades', () => {
    const dotCell = document.createElement('div')
    dotCell.textContent = '•'
    expect(isCellHistoryDot(dotCell)).toBe(true)
    expect(hasActualGrade(dotCell)).toBe(false)
  })

  it('detects absent and late attendance conflicts', () => {
    const absent = document.createElement('div')
    absent.textContent = 'Н'
    expect(getCellAttendanceConflict(absent)).toEqual({ hasConflict: true, type: 'absent' })

    const late = document.createElement('div')
    late.innerHTML = '<span data-awesome-tooltip="Запізнився на урок"></span>'
    expect(getCellAttendanceConflict(late)).toEqual({ hasConflict: true, type: 'late' })
  })

  it('matches mandatory work patterns and avoids false positives', () => {
    expect(MANDATORY_ASSESSMENT_REGEX.test('Контрольна робота №1')).toBe(true)
    expect(MANDATORY_ASSESSMENT_REGEX.test('Практична робота')).toBe(true)
    expect(MANDATORY_ASSESSMENT_REGEX.test('Діагностичний тест')).toBe(true)
    expect(MANDATORY_ASSESSMENT_REGEX.test('Контрольні запитання')).toBe(false)
  })

  it('validates allowed family columns', () => {
    expect(isAllowedFamilyColumnTitle('Завдання')).toBe(true)
    expect(isAllowedFamilyColumnTitle('I семестр')).toBe(true)
    expect(isAllowedFamilyColumnTitle('Річна')).toBe(true)
    expect(isAllowedFamilyColumnTitle('Заняття')).toBe(false)
    expect(isAllowedFamilyColumnTitle('Тематична оцінка')).toBe(false)
  })

  it('parses Ukrainian lesson date from tooltip or DOM numbers', () => {
    const block = document.createElement('div')
    block.innerHTML = `
      <div class="gradebook-narrow__header-date" data-awesome-tooltip="Урок: Середа, 12-го листопада, 09:55"></div>
    `
    const parsed = parseLessonDate(block)
    expect(parsed).not.toBeNull()
    expect(parsed?.getMonth()).toBe(10) // November (0-indexed)
    expect(parsed?.getDate()).toBe(12)
  })
})
