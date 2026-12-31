import { expect, it } from 'vitest'

import { formatSalary } from './salary'

const NONE = { salaryCurrency: null, salaryMin: null, salaryMax: null, salaryRange: null }
const won = (salaryMin: number | null, salaryMax: number | null) =>
  formatSalary({ ...NONE, salaryCurrency: 'KRW', salaryMin, salaryMax })

it('writes won in units of 10,000 when nothing is lost', () => {
  expect(won(55_000_000, 65_000_000)).toBe('5,500만~6,500만 원')
  expect(won(55_000_000, 55_000_000)).toBe('5,500만 원')
  expect(won(55_000_000, null)).toBe('5,500만 원 이상')
  expect(won(null, 65_000_000)).toBe('6,500만 원 이하')
  expect(won(55_005_000, 65_000_000)).toBe('55,005,000~65,000,000원')
})

it('writes other currencies with their sign', () => {
  expect(formatSalary({ ...NONE, salaryCurrency: 'USD', salaryMin: 100_000, salaryMax: 120_000 })).toBe('$100,000~$120,000')
  expect(formatSalary({ ...NONE, salaryCurrency: 'EUR', salaryMin: null, salaryMax: 70_000 })).toBe('€70,000 이하')
  expect(formatSalary({ ...NONE, salaryCurrency: 'JPY', salaryMin: 8_000_000, salaryMax: null })).toBe('¥8,000,000 이상')
})

it('shows the old text only until there is an amount', () => {
  expect(formatSalary({ ...NONE, salaryRange: '협의' })).toBe('협의')
  expect(formatSalary({ ...NONE, salaryCurrency: 'KRW', salaryMin: 50_000_000, salaryRange: '협의' })).toBe('5,000만 원 이상')
  expect(formatSalary(NONE)).toBeNull()
})
