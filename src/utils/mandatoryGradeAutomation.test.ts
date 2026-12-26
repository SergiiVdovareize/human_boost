import { beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { HA_CLASSES } from '@/constants/selectors'
import useStudentStatusesStore from '@/stores/useStudentStatusesStore'
import { highlightMandatoryTargetCells } from './mandatoryGradeAutomation'

describe('mandatoryGradeAutomation', () => {
  beforeAll(() => {
    if (!('innerText' in HTMLElement.prototype)) {
      Object.defineProperty(HTMLElement.prototype, 'innerText', {
        get() {
          return this.textContent ?? ''
        },
        configurable: true,
      })
    }
  })

  beforeEach(() => {
    useStudentStatusesStore.setState({
      classId: 100,
      statuses: { s2: 'family' },
      allStatuses: { '100': { s2: 'family' } },
      nameToIdMap: {
        'Глазунов Микита': 's1',
        'Горбунов Семен': 's2',
        'Жалнін Ярослав': 's3',
      },
      idToNameMap: {},
      isLoaded: true,
    })

    document.body.innerHTML = `
      <div class="gradebook-container__table2-outlet">
        <div class="gradebook-container__table2-row">
          <div class="smart-cell smart-cell--width-270"><div class="bem-user__name">Глазунов Микита</div></div>
          <div class="gradebook-narrow__cell" data-col="0"></div>
          <div class="gradebook-narrow__cell" data-col="1"></div>
        </div>
        <div class="gradebook-container__table2-row">
          <div class="smart-cell smart-cell--width-270"><div class="bem-user__name">Горбунов Семен</div></div>
          <div class="gradebook-narrow__cell" data-col="0"></div>
          <div class="gradebook-narrow__cell" data-col="1"></div>
        </div>
        <div class="gradebook-container__table2-row">
          <div class="smart-cell smart-cell--width-270"><div class="bem-user__name">Жалнін Ярослав</div></div>
          <div class="gradebook-narrow__cell" data-col="0"></div>
          <div class="gradebook-narrow__cell" data-col="1"></div>
        </div>
      </div>
    `
  })

  it('excludes inactive students and unchecked students from highlightMandatoryTargetCells', () => {
    highlightMandatoryTargetCells(1, 0, false, ['Жалнін Ярослав'])

    const rows = document.querySelectorAll('.gradebook-container__table2-row')
    expect(
      rows[0].querySelector('[data-col="1"]')?.classList.contains(HA_CLASSES.COPY_PREVIEW)
    ).toBe(true)
    expect(
      rows[1].querySelector('[data-col="1"]')?.classList.contains(HA_CLASSES.COPY_PREVIEW)
    ).toBe(false)
    expect(
      rows[2].querySelector('[data-col="1"]')?.classList.contains(HA_CLASSES.COPY_PREVIEW)
    ).toBe(false)
  })
})
