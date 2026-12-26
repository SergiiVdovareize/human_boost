import { beforeEach, describe, expect, it } from 'vitest'

import { detectPageContext } from './navigation'

describe('navigation.detectPageContext', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    window.history.pushState({}, '', '/')
  })

  it('detects gradebook page with classId', () => {
    window.history.pushState({}, '', '/gradebook/1544473')
    const ctx = detectPageContext()
    expect(ctx.type).toBe('gradebook')
    expect(ctx.classId).toBe(1544473)
  })

  it('detects thematic assessment page with thematicId', () => {
    window.history.pushState(
      {},
      '',
      '/thematic-assessment/1544473?tab=8132209&type=thematic&user=1065268'
    )
    const ctx = detectPageContext()
    expect(ctx.type).toBe('thematic')
    expect(ctx.thematicId).toBe(1544473)
  })

  it('detects lesson page with lessonId', () => {
    window.history.pushState({}, '', '/lesson/91324290')
    const ctx = detectPageContext()
    expect(ctx.type).toBe('lesson')
    expect(ctx.lessonId).toBe(91324290)
  })

  it('detects schedule page by URL or DOM', () => {
    window.history.pushState({}, '', '/schedule')
    expect(detectPageContext().type).toBe('schedule')

    window.history.pushState({}, '', '/home')
    document.body.innerHTML = '<div class="calendar-events-container"></div>'
    expect(detectPageContext().type).toBe('schedule')
  })

  it('falls back to other for unrelated pages', () => {
    window.history.pushState({}, '', '/settings')
    const ctx = detectPageContext()
    expect(ctx.type).toBe('other')
    expect(ctx.classId).toBe(0)
  })
})
