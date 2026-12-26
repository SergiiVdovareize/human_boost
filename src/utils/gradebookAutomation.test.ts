import { beforeEach, describe, expect, it } from 'vitest'

import useStudentStatusesStore from '@/stores/useStudentStatusesStore'
import { getAllEligibleCopyItemsForPeriod, getCellNumericGrade } from './gradebookAutomation'

describe('gradebookAutomation', () => {
  beforeEach(() => {
    useStudentStatusesStore.setState({
      classId: 10,
      statuses: { s2: 'withdrawn' },
      allStatuses: { '10': { s2: 'withdrawn' } },
      nameToIdMap: {
        'Активний Учень': 's1',
        'Вибулий Учень': 's2',
        'Відсутній Учень': 's3',
      },
      idToNameMap: {},
      isLoaded: true,
    })

    document.body.innerHTML = `
      <div class="g-main-header">
        <div class="gradebook-narrow__main-header__item">
          <a class="gradebook-narrow__header-title-text">1.1 Тема</a>
          <div class="gradebook-narrow__header-date">04 <span class="date__day-text">Лис</span></div>
          <div class="gradebook-narrow__header-item">Відвідуваність</div>
          <div class="gradebook-narrow__header-item">Заняття</div>
          <div class="gradebook-narrow__header-item">Завдання</div>
        </div>
      </div>
      <div class="gradebook-container__table2-outlet">
        <div class="gradebook-container__table2-row">
          <div class="smart-cell smart-cell--width-270"><div class="bem-user__name">Активний Учень</div></div>
          <div class="gradebook-narrow__cell"></div>
          <div class="gradebook-narrow__cell"><div class="badge__item--no-border">6</div></div>
          <div class="gradebook-narrow__cell"><div class="badge__item--no-border">10</div></div>
        </div>
        <div class="gradebook-container__table2-row">
          <div class="smart-cell smart-cell--width-270"><div class="bem-user__name">Вищий Учень</div></div>
          <div class="gradebook-narrow__cell"></div>
          <div class="gradebook-narrow__cell"><div class="badge__item--no-border">11</div></div>
          <div class="gradebook-narrow__cell"><div class="badge__item--no-border">9</div></div>
        </div>
        <div class="gradebook-container__table2-row">
          <div class="smart-cell smart-cell--width-270"><div class="bem-user__name">Відсутній Учень</div></div>
          <div class="gradebook-narrow__cell"></div>
          <div class="gradebook-narrow__cell"><span class="pseudo-button--color-red">Н</span></div>
          <div class="gradebook-narrow__cell"><div class="badge__item--no-border">8</div></div>
        </div>
      </div>
    `
  })

  it('extracts numeric grades 1-12 from cells', () => {
    const cell = document.createElement('div')
    cell.innerHTML = '<div class="badge__item--no-border">12</div>'
    expect(getCellNumericGrade(cell)).toBe(12)

    const empty = document.createElement('div')
    expect(getCellNumericGrade(empty)).toBeNull()
  })

  it('collects eligible copy items respecting overwriteLower and skipping absent targets', () => {
    const noOverwrite = getAllEligibleCopyItemsForPeriod('taskToLesson', false)
    expect(noOverwrite.periodTitle).toContain('Листопад')
    expect(noOverwrite.lessons).toHaveLength(1)
    expect(noOverwrite.items).toHaveLength(0)

    const withOverwrite = getAllEligibleCopyItemsForPeriod('taskToLesson', true)
    expect(withOverwrite.items).toHaveLength(1)
    expect(withOverwrite.items[0].studentName).toBe('Активний Учень')
    expect(withOverwrite.items[0].sourceGrade).toBe(10)
    expect(withOverwrite.items[0].currentTargetGrade).toBe(6)
  })
})
