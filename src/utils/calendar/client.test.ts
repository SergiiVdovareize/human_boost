import { describe, expect, it } from 'vitest'

import { parseCalendarApiResponse } from './client'

describe('calendar client', () => {
  it('parses calendar API events into LessonEventStatus items', () => {
    const statuses = parseCalendarApiResponse({
      lessonEvents: [
        {
          id: 1,
          theme_id: 100,
          group_id: 10,
          date: 1794301200,
          date_start: '2026-11-10 09:00:00',
          date_finish: '2026-11-10 09:45:00',
          group: {
            id: 10,
            number: 6,
            letter: 1,
            subgroup: 2,
            subject: { id: 1, i18n: { name: 'Інформатика' } },
          },
          homeTasks: [{ id: 10, theme_id: 100, published: 2 }],
        },
        {
          id: 2,
          theme_id: 101,
          group_id: 11,
          date: 1794387600,
          date_start: '2026-11-11 10:00:00',
          date_finish: '2026-11-11 10:45:00',
          group: {
            id: 11,
            number: 5,
            letter: 0,
            subgroup: null,
            subject: { id: 2, i18n: { name: 'Математика' } },
          },
        },
      ],
      lessonTasks: [{ id: 50, theme_id: 100, type_id: 10, published: 2, published_at: 1794301200 }],
    })

    expect(statuses).toHaveLength(2)
    expect(statuses[0].isLessonPublished).toBe(true)
    expect(statuses[0].hasPublishedTask).toBe(true)
    expect(statuses[0].groupText).toBe('6Б (2 група)')

    expect(statuses[1].hasLessonTask).toBe(false)
    expect(statuses[1].hasPublishedTask).toBe(false)
    expect(statuses[1].groupText).toBe('5А')
  })
})
