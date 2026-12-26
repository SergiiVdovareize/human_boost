import { beforeEach, describe, expect, it } from 'vitest'

import useSettingsStore, { DEFAULT_SETTINGS } from '@/stores/useSettingsStore'
import useStudentStatusesStore from '@/stores/useStudentStatusesStore'
import { refreshLessonStudentBadges } from './lessonStatusDOM'

describe('lessonStatusDOM', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/thematic-assessment/100')
    useSettingsStore.setState({ settings: { ...DEFAULT_SETTINGS }, isLoaded: true })
    useStudentStatusesStore.setState({
      classId: 100,
      statuses: { s1: 'family', s2: 'abroad' },
      allStatuses: { '100': { s1: 'family', s2: 'abroad' } },
      nameToIdMap: {
        'Голенко Артемій': 's1',
        'Бабич Марія': 's2',
      },
      idToNameMap: {},
      isLoaded: true,
    })
  })

  it('renders status badge in thematic header without duplicating corner tag', () => {
    document.body.innerHTML = `
      <div class="left-panel">
        <div class="user-item">Голенко Артемій 4</div>
      </div>
      <div class="thematic-assessment-page__user-header">
        <div class="bem-user">
          <div class="bem-user__group">
            <div class="bem-user__name">Голенко  Артемій</div>
          </div>
        </div>
      </div>
    `

    refreshLessonStudentBadges()

    const header = document.querySelector('.thematic-assessment-page__user-header')!
    expect(header.querySelectorAll('.ha-thematic-header-status')).toHaveLength(1)
    expect(header.querySelector('.ha-thematic-header-status')?.textContent).toBe('сімейник')
    expect(header.querySelector('.ha-lesson-status-tag')).toBeNull()

    const listTag = document.querySelector('.left-panel .user-item .ha-lesson-status-tag')
    expect(listTag?.textContent).toBe('сімейник')
  })

  it('updates gradebook tool-panel inside bem-user__name and ignores gradebook table rows', () => {
    window.history.pushState({}, '', '/gradebook/100')
    document.body.innerHTML = `
      <div class="gradebook-container">
        <div class="gradebook-container__table2-outlet">
          <div class="gradebook-container__table2-row">
            <div class="smart-cell smart-cell--width-270">
              <div class="bem-user"><div class="bem-user__name">Бабич Марія</div></div>
            </div>
          </div>
        </div>
        <div class="gradebook-page__tool-panel">
          <div class="tool-panel__left-part">
            <div class="bem-user"><div class="bem-user__name">Бабич Марія</div></div>
          </div>
        </div>
      </div>
    `

    refreshLessonStudentBadges()

    const tableRowTag = document.querySelector(
      '.gradebook-container__table2-row .ha-lesson-status-tag'
    )
    expect(tableRowTag).toBeNull()

    const toolPanelTag = document.querySelector(
      '.tool-panel__left-part .bem-user__name .ha-lesson-status-tag'
    )
    expect(toolPanelTag?.textContent).toBe('закордонник')
  })
})
