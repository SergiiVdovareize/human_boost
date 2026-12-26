import { STUDENT_STATUS_LIST } from '@/constants/studentStatuses'
import type { StudentStatusType } from '@/types'

let activeDropdown: HTMLElement | null = null
let activeDocClickHandler: ((e: MouseEvent) => void) | null = null

export interface OpenStatusDropdownOptions {
  anchorEl: HTMLElement
  currentStatus: StudentStatusType
  onSelect: (status: StudentStatusType) => void | Promise<void>
}

function createCheckmarkSvg(): SVGSVGElement {
  const svgNS = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(svgNS, 'svg')
  svg.setAttribute('class', 'ha-status-check')
  svg.setAttribute('viewBox', '0 0 16 16')
  svg.setAttribute('width', '14')
  svg.setAttribute('height', '14')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '2')

  const path = document.createElementNS(svgNS, 'path')
  path.setAttribute('d', 'M3.5 8.5L6.5 11.5L12.5 4.5')
  svg.appendChild(path)
  return svg
}

/**
 * Closes any currently open student status dropdown popover and cleans up its listener.
 */
export function closeStatusDropdown(): void {
  if (activeDocClickHandler) {
    document.removeEventListener('click', activeDocClickHandler, true)
    activeDocClickHandler = null
  }
  if (activeDropdown) {
    activeDropdown.remove()
    activeDropdown = null
  }
}

/**
 * Opens a positioned student status dropdown anchored to `anchorEl`.
 */
export function openStatusDropdown({
  anchorEl,
  currentStatus,
  onSelect,
}: OpenStatusDropdownOptions): void {
  closeStatusDropdown()

  const rect = anchorEl.getBoundingClientRect()
  const dropdown = document.createElement('div')
  dropdown.className = 'ha-status-dropdown'
  dropdown.style.position = 'fixed'
  dropdown.style.zIndex = '999999'

  const header = document.createElement('div')
  header.className = 'ha-status-dropdown-header'
  header.textContent = 'Статус учня:'
  dropdown.appendChild(header)

  STUDENT_STATUS_LIST.forEach((option) => {
    const isActive = option.value === currentStatus
    const item = document.createElement('div')
    item.className = `ha-status-dropdown-item ${isActive ? 'ha-status-dropdown-item--active' : ''}`

    const dot = document.createElement('span')
    dot.className = `ha-status-dot ha-status-dot--${option.value}`

    const label = document.createElement('span')
    label.className = 'ha-status-dropdown-text'
    label.textContent = option.label

    item.append(dot, label)
    if (isActive) {
      item.appendChild(createCheckmarkSvg())
    }

    item.onclick = async (e) => {
      e.stopPropagation()
      e.preventDefault()
      closeStatusDropdown()
      await onSelect(option.value)
    }

    dropdown.appendChild(item)
  })

  document.body.appendChild(dropdown)
  activeDropdown = dropdown

  const dropdownHeight = dropdown.offsetHeight || 180
  const dropdownWidth = dropdown.offsetWidth || 170

  const spaceBelow = window.innerHeight - rect.bottom
  const spaceAbove = rect.top
  const openUpwards = spaceBelow < dropdownHeight + 8 && spaceAbove > spaceBelow

  let top = openUpwards ? rect.top - dropdownHeight - 4 : rect.bottom + 4
  top = Math.max(8, Math.min(top, window.innerHeight - dropdownHeight - 8))

  let left = rect.left
  left = Math.max(8, Math.min(left, window.innerWidth - dropdownWidth - 8))

  dropdown.style.top = `${top}px`
  dropdown.style.left = `${left}px`

  if (openUpwards) {
    dropdown.classList.add('ha-status-dropdown--upwards')
  }

  activeDocClickHandler = (e: MouseEvent) => {
    if (!dropdown.contains(e.target as Node) && e.target !== anchorEl) {
      closeStatusDropdown()
    }
  }
  const handlerRef = activeDocClickHandler
  setTimeout(() => {
    if (activeDocClickHandler === handlerRef) {
      document.addEventListener('click', handlerRef, true)
    }
  }, 0)
}
