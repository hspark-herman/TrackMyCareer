import { expect, it } from 'vitest'

import { timeZoneOptions } from './timeZones'

const labels = (day: string, selected = 'Asia/Seoul') => timeZoneOptions(day, selected).map(({ label }) => label)

it('gives the offsets of the day, which change in summer', () => {
  expect(labels('2027-01-08')).toEqual([
    '서울 (GMT+9)',
    '싱가포르 (GMT+8)',
    '런던 (GMT+0)',
    '뉴욕 (GMT-5)',
    '샌프란시스코 (GMT-8)',
  ])
  expect(labels('2027-07-08').slice(2)).toEqual(['런던 (GMT+1)', '뉴욕 (GMT-4)', '샌프란시스코 (GMT-7)'])
})

it('keeps a saved zone that is not in the list', () => {
  expect(labels('', 'Asia/Tokyo')).toContain('Asia/Tokyo (GMT+9)')
})
