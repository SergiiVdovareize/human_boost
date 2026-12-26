import { beforeEach, describe, expect, it } from 'vitest'

import { HA_CLASSES } from '@/constants/selectors'
import useSettingsStore, { DEFAULT_SETTINGS } from '@/stores/useSettingsStore'
import useStudentStatusesStore from '@/stores/useStudentStatusesStore'
import { hasActualGrade, isCellAbsentMark, refreshStudentStatusBadges } from './studentStatusDOM'

describe('studentStatusDOM', () => {
  beforeEach(() => {
    useSettingsStore.setState({
      settings: { ...DEFAULT_SETTINGS },
      isLoaded: true,
    })

    useStudentStatusesStore.setState({
      classId: 200,
      statuses: {
        s_family: 'family',
        s_abroad: 'abroad',
        s_withdrawn: 'withdrawn',
      },
      allStatuses: {
        '200': {
          s_family: 'family',
          s_abroad: 'abroad',
          s_withdrawn: 'withdrawn',
        },
      },
      nameToIdMap: {
        'Сімейник Учень': 's_family',
        'Закордонник Учень': 's_abroad',
        'Вибулий Учень': 's_withdrawn',
        'Активний Учень': 's_active',
      },
      idToNameMap: {},
      isLoaded: true,
    })
  })

  it('distinguishes actual grades from absent marks', () => {
    const gradeCell = document.createElement('div')
    gradeCell.innerHTML = '<div class="rating">9</div>'
    expect(hasActualGrade(gradeCell)).toBe(true)
    expect(isCellAbsentMark(gradeCell)).toBe(false)

    const absentCell = document.createElement('div')
    absentCell.textContent = 'Н'
    expect(hasActualGrade(absentCell)).toBe(false)
    expect(isCellAbsentMark(absentCell)).toBe(true)
  })

  it('highlights forbidden grades for family students and allows Завдання / І семестр / Річна', () => {
    document.body.innerHTML = `
      <div class="g-main-header">
        <div class="gradebook-narrow__main-header__item">
          <a class="gradebook-narrow__header-title-text">1.1 Звичайний урок</a>
          <div class="gradebook-narrow__header-date">01 <span class="date__day-text">Лис</span></div>
          <div class="gradebook-narrow__header-item">Відвідуваність</div>
          <div class="gradebook-narrow__header-item">Заняття</div>
          <div class="gradebook-narrow__header-item">Завдання</div>
        </div>
        <div class="gradebook-narrow__main-header__item">
          <div class="gradebook-narrow__header-item">Тематична оцінка</div>
          <div class="gradebook-narrow__header-item">I семестр</div>
          <div class="gradebook-narrow__header-item">Річна</div>
        </div>
      </div>
      <div class="gradebook-container__table2-outlet">
        <div class="gradebook-container__table2-row">
          <div class="smart-cell smart-cell--width-270"><div class="bem-user"><div class="bem-user__name">Сімейник Учень</div></div></div>
          <div class="gradebook-narrow__cell" data-col="att">Н</div>
          <div class="gradebook-narrow__cell" data-col="lesson"><div class="rating">10</div></div>
          <div class="gradebook-narrow__cell" data-col="task"><div class="rating">10</div></div>
          <div class="gradebook-narrow__cell" data-col="thematic"><div class="rating">10</div></div>
          <div class="gradebook-narrow__cell" data-col="sem"><div class="rating">10</div></div>
          <div class="gradebook-narrow__cell" data-col="year"><div class="rating">10</div></div>
        </div>
      </div>
    `

    refreshStudentStatusBadges()

    const row = document.querySelector('.gradebook-container__table2-row')!
    // Absent mark in inactive student -> conflict
    expect(row.querySelector('[data-col="att"]')?.classList.contains(HA_CLASSES.CONFLICT_CELL)).toBe(
      true
    )
    // Forbidden grade in Заняття & Тематична оцінка -> conflict
    expect(
      row.querySelector('[data-col="lesson"]')?.classList.contains(HA_CLASSES.CONFLICT_CELL)
    ).toBe(true)
    expect(
      row.querySelector('[data-col="thematic"]')?.classList.contains(HA_CLASSES.CONFLICT_CELL)
    ).toBe(true)
    // Allowed grades in Завдання, I семестр, Річна -> NO conflict
    expect(
      row.querySelector('[data-col="task"]')?.classList.contains(HA_CLASSES.CONFLICT_CELL)
    ).toBe(false)
    expect(row.querySelector('[data-col="sem"]')?.classList.contains(HA_CLASSES.CONFLICT_CELL)).toBe(
      false
    )
    expect(
      row.querySelector('[data-col="year"]')?.classList.contains(HA_CLASSES.CONFLICT_CELL)
    ).toBe(false)
  })

  it('highlights Заняття vs Завдання mismatch and mandatory missing grades', () => {
    document.body.innerHTML = `
      <div class="g-main-header">
        <div class="gradebook-narrow__main-header__item">
          <a class="gradebook-narrow__header-title-text">1.1 Тема</a>
          <div class="gradebook-narrow__header-date"><span class="date__day-number">01</span> <span class="date__day-text">Лист</span></div>
          <div class="gradebook-narrow__header-item">Заняття</div>
          <div class="gradebook-narrow__header-item">Завдання</div>
        </div>
        <div class="gradebook-narrow__main-header__item">
          <a class="gradebook-narrow__header-title-text">Контрольна робота №1</a>
          <div class="gradebook-narrow__header-date"><span class="date__day-number">05</span> <span class="date__day-text">Лист</span></div>
          <div class="gradebook-narrow__header-item">Заняття</div>
          <div class="gradebook-narrow__header-item">Завдання</div>
        </div>
      </div>
      <div class="gradebook-container__table2-outlet">
        <div class="gradebook-container__table2-row">
          <div class="smart-cell smart-cell--width-270"><div class="bem-user"><div class="bem-user__name">Активний Учень</div></div></div>
          <div class="gradebook-narrow__cell" data-col="l1"><div class="rating">8</div></div>
          <div class="gradebook-narrow__cell" data-col="t1"><div class="rating">11</div></div>
          <div class="gradebook-narrow__cell" data-col="l2"></div>
          <div class="gradebook-narrow__cell" data-col="t2"></div>
        </div>
      </div>
    `

    refreshStudentStatusBadges()

    const row = document.querySelector('.gradebook-container__table2-row')!
    expect(
      row.querySelector('[data-col="l1"]')?.classList.contains(HA_CLASSES.GRADE_MISMATCH_CELL)
    ).toBe(true)
    expect(
      row.querySelector('[data-col="t1"]')?.classList.contains(HA_CLASSES.GRADE_MISMATCH_CELL)
    ).toBe(true)
    expect(
      row.querySelector('[data-col="l2"]')?.classList.contains(HA_CLASSES.MANDATORY_MISSING_CELL)
    ).toBe(true)
    expect(
      row.querySelector('[data-col="t2"]')?.classList.contains(HA_CLASSES.MANDATORY_MISSING_CELL)
    ).toBe(true)
  })
})
