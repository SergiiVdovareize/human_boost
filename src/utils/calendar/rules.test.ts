import { describe, expect, it } from 'vitest'

import { cleanText, isTaskIssued } from './rules'

describe('calendar rules', () => {
  it('normalizes quotes and whitespace in cleanText', () => {
    expect(cleanText('  «Тема   уроку»  ')).toBe('тема уроку')
  })

  it('detects issued vs draft tasks in isTaskIssued', () => {
    expect(isTaskIssued(null)).toBe(false)
    expect(isTaskIssued({ published: 1, published_at: '2026-01-01' })).toBe(false)
    expect(isTaskIssued({ published: 2 })).toBe(true)
    expect(isTaskIssued({ _recipients: 'a:0:{}' })).toBe(false)
    expect(isTaskIssued({ _recipients: 'a:3:{i:0;i:1;}' })).toBe(true)
    expect(isTaskIssued({ recipients_count: 5 })).toBe(true)
  })
})
