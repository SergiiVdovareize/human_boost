import { describe, expect, it } from 'vitest'

import { extractStudentFirstName, isSubmissionPendingReview } from './lessonHomeworkReview'

describe('lessonHomeworkReview', () => {
  it('extracts Ukrainian first name from full name', () => {
    expect(extractStudentFirstName("Костенко Максим В'ячеславович")).toBe('Максим')
    expect(extractStudentFirstName('Петренко Олена')).toBe('Олена')
    expect(extractStudentFirstName('Максим')).toBe('Максим')
  })

  it('returns true only when submission status is awaiting review', () => {
    const container = document.createElement('div')
    container.innerHTML = `
      <div class="expand-block__header-info-text">Очікує</div>
      <button>Повернути на доопрацювання</button>
    `
    expect(isSubmissionPendingReview(container)).toBe(true)
  })

  it('returns false for Прийнято even when Повернути на доопрацювання button is present', () => {
    const container = document.createElement('div')
    container.innerHTML = `
      <div class="expand-block__header-info-text">Прийнято</div>
      <button>Повернути на доопрацювання</button>
    `
    expect(isSubmissionPendingReview(container)).toBe(false)
  })

  it('returns false for Повернуто and Виконують', () => {
    const container = document.createElement('div')
    container.innerHTML = `<div class="expand-block__header-info-text">Повернуто</div>`
    expect(isSubmissionPendingReview(container)).toBe(false)

    container.innerHTML = `<div class="expand-block__header-info-text">Виконують</div>`
    expect(isSubmissionPendingReview(container)).toBe(false)
  })
})
