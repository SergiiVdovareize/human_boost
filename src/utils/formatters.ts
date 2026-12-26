/**
 * Normalizes student full names by collapsing consecutive whitespace and trimming.
 */
export function normalizeStudentName(name: string): string {
  return name.replace(/\s+/g, ' ').trim()
}

export const UK_MONTH_PATTERNS: readonly RegExp[] = [
  /січ/i,
  /лют/i,
  /бер/i,
  /квіт/i,
  /трав/i,
  /черв/i,
  /лип/i,
  /серп/i,
  /вер/i,
  /жов/i,
  /лист/i,
  /груд/i,
]

export const UK_MONTH_NAMES_BY_SHORT: Record<string, string> = {
  січ: 'Січень',
  лют: 'Лютий',
  бер: 'Березень',
  квіт: 'Квітень',
  кві: 'Квітень',
  трав: 'Травень',
  тра: 'Травень',
  черв: 'Червень',
  чер: 'Червень',
  лип: 'Липень',
  серп: 'Серпень',
  сер: 'Серпень',
  вер: 'Вересень',
  жовт: 'Жовтень',
  жов: 'Жовтень',
  лист: 'Листопад',
  лис: 'Листопад',
  груд: 'Грудень',
  гру: 'Грудень',
}
