import { UK_MONTH_PATTERNS } from '@/utils/formatters'
import { cellAbsent } from '@/utils/gradebook'

/**
 * Checks whether a cell contains only the history dot (indicator that an assessment was previously deleted).
 */
export function isCellHistoryDot(cell: HTMLElement): boolean {
  const text = (cell.textContent || '').trim()

  if (/\d/.test(text)) {
    return false
  }

  if (/[a-zA-Zа-яА-ЯіїєґІЇЄҐ]/.test(text)) {
    return false
  }

  if (cell.querySelector('[icon="i_indicator"], .badge__item--opacity-03')) {
    return true
  }

  if (text === '.' || text === '•' || text === '·' || text === '●') {
    return true
  }

  return false
}

/**
 * Checks whether a gradebook cell contains an absence ("Н") mark.
 */
export function isCellAbsentMark(cell: HTMLElement): boolean {
  if (cell.querySelector('ng-spinner, .ng-spinner')) {
    return false
  }

  if (isCellHistoryDot(cell)) {
    return false
  }

  if (
    cellAbsent(cell) ||
    cell.querySelector(
      '.pseudo-button--color-red, [class*="pseudo-button--color-red"], [class*="icon2--color-lightred"], [class*="icon2--color-red"], [icon="absent"], [icon="i_absent"], [icon*="absent"]'
    )
  ) {
    return true
  }

  const text = (cell.textContent || '').trim().toUpperCase()
  return text === 'Н' || text === 'H'
}

/**
 * Checks whether a gradebook cell contains a "late" ("Запізнився") mark.
 */
export function isCellLateMark(cell: HTMLElement): boolean {
  if (cell.querySelector('ng-spinner, .ng-spinner')) {
    return false
  }

  if (isCellHistoryDot(cell)) {
    return false
  }

  const tooltippedEls = cell.querySelectorAll<HTMLElement>('[data-awesome-tooltip], [title]')
  for (const el of Array.from(tooltippedEls)) {
    const tip = (el.getAttribute('data-awesome-tooltip') || el.getAttribute('title') || '').trim()
    if (/запізн/i.test(tip)) {
      return true
    }
  }

  return Boolean(
    cell.querySelector(
      '.pseudo-button--color-yellow, .pseudo-button--color-orange, [class*="pseudo-button--color-yellow"], [class*="pseudo-button--color-orange"], [icon*="late"], [icon*="delay"], [class*="icon2--color-yellow"], [class*="icon2--color-orange"]'
    )
  )
}

export interface CellAttendanceConflict {
  hasConflict: boolean
  type?: 'absent' | 'late'
}

/**
 * Returns whether a cell has an absence or late attendance mark.
 */
export function getCellAttendanceConflict(cell: HTMLElement): CellAttendanceConflict {
  if (isCellAbsentMark(cell)) {
    return { hasConflict: true, type: 'absent' }
  }
  if (isCellLateMark(cell)) {
    return { hasConflict: true, type: 'late' }
  }
  return { hasConflict: false }
}

/**
 * Strict regex for mandatory works:
 * Requires pairs of [Type] + [Form/Activity] or abbreviations (п/р, к/р, л/р, д/р, с/р) or 'практикум'.
 */
export const MANDATORY_ASSESSMENT_REGEX =
  /(?:(?:^|[^\p{L}\p{N}])(?:контрольн|практичн|діагностичн|лабораторн|самостійн)[\p{L}]*(?:\s+[^\s]+){0,2}\s+(?:робот|завдан|тест|тестуван|дослідженн)[\p{L}]*|(?:^|[^\p{L}\p{N}])(?:робот|завдан|тест|тестуван|дослідженн)[\p{L}]*(?:\s+[^\s]+){0,2}\s+(?:контрольн|практичн|діагностичн|лабораторн|самостійн)[\p{L}]*|(?:^|[^\p{L}\p{N}])(?:п\/р|к\/р|л\/р|д\/р|с\/р|п\.р\.|к\.р\.|л\.р\.|д\.р\.|с\.р\.)(?:$|[^\p{L}\p{N}])|(?:^|[^\p{L}\p{N}])практикум[\p{L}]*)/iu

/**
 * Checks whether a gradebook cell contains an actual grade/assessment
 * (not empty, not a history indicator dot, and not an absence "Н" or "Запізнився" mark).
 */
export function hasActualGrade(cell: HTMLElement): boolean {
  if (isCellHistoryDot(cell)) {
    return false
  }

  if (
    cellAbsent(cell) ||
    cell.querySelector(
      '.pseudo-button--color-red, [class*="pseudo-button--color-red"], [class*="icon2--color-lightred"], [class*="icon2--color-red"], [icon="absent"], [icon="i_absent"], [icon*="absent"]'
    )
  ) {
    return false
  }

  if (isCellLateMark(cell)) {
    return false
  }

  const text = (cell.textContent || '').trim()
  if (text.toUpperCase() === 'Н' || text.toUpperCase() === 'H') {
    return false
  }

  if (/\d+/.test(text)) {
    return true
  }

  if (/(?:зар|зарах|вивч|звільн)/i.test(text)) {
    return true
  }

  return Boolean(cell.querySelector('ng-universal-assessment .icon2:not([icon="i_indicator"])'))
}

/**
 * Checks whether a gradebook cell contains any assessment, grade, or attendance mark.
 */
export function isCellFilledWithGradeOrAbsent(cell: HTMLElement): boolean {
  return isCellAbsentMark(cell) || isCellLateMark(cell) || hasActualGrade(cell)
}

/**
 * Checks whether a subcolumn title is allowed to hold grades for family-education ("Сімейник") students.
 */
export function isAllowedFamilyColumnTitle(subColumnTitle: string): boolean {
  return /завдання|семестр|річн/i.test(subColumnTitle)
}

function resolveLessonYear(lessonMonth: number): number {
  let baseYear = new Date().getFullYear()
  let baseMonth = new Date().getMonth()

  try {
    const params = new URLSearchParams(window.location.search)
    const dateParam = params.get('date')
    if (dateParam) {
      const parts = dateParam.split('-')
      if (parts.length >= 2) {
        const y = parseInt(parts[0], 10)
        const m = parseInt(parts[1], 10) - 1
        if (!isNaN(y) && y > 2000) baseYear = y
        if (!isNaN(m) && m >= 0 && m <= 11) baseMonth = m
      }
    }
  } catch (e) {
    void e
  }

  if (baseMonth >= 8 && lessonMonth < 8) {
    return baseYear + 1
  }
  if (baseMonth < 8 && lessonMonth >= 8) {
    return baseYear - 1
  }
  return baseYear
}

export function parseLessonDate(lessonBlock: HTMLElement | null): Date | null {
  if (!lessonBlock) return null

  const dateEl = lessonBlock.querySelector('.gradebook-narrow__header-date, .g-main-header__date')
  const tooltip = dateEl?.getAttribute('data-awesome-tooltip') || ''
  const cleanTooltip = tooltip.replace(/^Урок:\s*/i, '').trim()

  let day: number | null = null
  let month: number | null = null

  const match = cleanTooltip.match(/(\d{1,2})(?:-[а-яіїєґ]+)?\s+([а-яіїєґ]+)/i)
  if (match) {
    day = parseInt(match[1], 10)
    const mIndex = UK_MONTH_PATTERNS.findIndex((rx) => rx.test(match[2]))
    if (mIndex !== -1) month = mIndex
  }

  if (day === null || month === null) {
    const dayText = lessonBlock.querySelector('.date__day-number')?.textContent?.trim()
    const monthText = lessonBlock.querySelector('.date__day-text')?.textContent?.trim()
    if (dayText && monthText) {
      const d = parseInt(dayText, 10)
      if (!isNaN(d)) day = d
      const mIndex = UK_MONTH_PATTERNS.findIndex((rx) => rx.test(monthText))
      if (mIndex !== -1) month = mIndex
    }
  }

  if (day === null || month === null) return null

  const year = resolveLessonYear(month)
  return new Date(year, month, day)
}
