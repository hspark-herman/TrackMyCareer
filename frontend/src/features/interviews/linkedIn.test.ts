import { expect, it } from 'vitest'

import { toInterviewerName } from './linkedIn'

it.each([
  ['  김서연 ', '김서연'],
  ['https://www.linkedin.com/in/seoyeon-kim-1a2b3c/', 'Seoyeon Kim'],
  ['linkedin.com/in/%EA%B9%80%EC%84%9C%EC%97%B0?trk=1', '김서연'],
  // Not readable, but still something to correct by hand.
  ['https://linkedin.com/in/123', '123'],
  ['https://linkedin.com/in/%E0%A4%A', '%E0%A4%A'],
])('turns %s into a name', (text, name) => {
  expect(toInterviewerName(text)).toBe(name)
})
