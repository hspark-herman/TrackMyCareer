import { expect, it } from 'vitest'

import { withAnd } from './korean'

it.each([
  ['쿠버네티스', '쿠버네티스와'],
  ["'결제팀'", "'결제팀'과"],
  ['Java', 'Java와(과)'],
  ['', '와(과)'],
])('adds the particle to %s', (text, expected) => {
  expect(withAnd(text)).toBe(expected)
})
