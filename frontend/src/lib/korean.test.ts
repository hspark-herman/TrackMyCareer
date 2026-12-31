import { expect, it } from 'vitest'

import { withAnd, withObject } from './korean'

it.each([
  ['쿠버네티스', '쿠버네티스와'],
  ["'결제팀'", "'결제팀'과"],
  ['Java', 'Java와(과)'],
  ['', '와(과)'],
])('adds the particle to %s', (text, expected) => {
  expect(withAnd(text)).toBe(expected)
})

it('adds the object particle', () => {
  expect(withObject('공고')).toBe('공고를')
  expect(withObject('면접')).toBe('면접을')
})
