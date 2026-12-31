import { describe, expect, it } from 'vitest'

import { describePlace, meetingLink } from './meetingLink'

const video = (place: string | null) => ({ format: 'VIDEO' as const, place })

describe('meetingLink', () => {
  it.each([
    ['https://meet.google.com/abc-defg-hij', 'https://meet.google.com/abc-defg-hij'],
    ['meet.google.com/abc-defg-hij', 'https://meet.google.com/abc-defg-hij'],
    ['https://us02web.zoom.us/j/123?pwd=a 비밀번호 4567', 'https://us02web.zoom.us/j/123?pwd=a'],
    ['javascript:alert(1)', null],
    ['링크는 메일로 온다', null],
    [null, null],
  ])('reads %s', (place, link) => {
    expect(meetingLink(video(place))).toBe(link)
  })

  it('is only for video interviews', () => {
    expect(meetingLink({ format: 'ON_SITE', place: 'https://map.example.com' })).toBeNull()
  })
})

describe('describePlace', () => {
  it.each([
    [video('https://meet.google.com/abc'), 'Google Meet'],
    [video('https://us02web.zoom.us/j/123'), 'Zoom'],
    [video('https://teams.microsoft.com/l/meetup'), 'Microsoft Teams'],
    [video('https://notzoom.us/j/123'), '화상'],
    [video(null), '화상'],
    [{ format: 'PHONE' as const, place: null }, '전화'],
    [{ format: 'PHONE' as const, place: '010-1234-5678' }, '전화 010-1234-5678'],
    [{ format: 'ON_SITE' as const, place: null }, '현장 방문'],
    [{ format: 'ON_SITE' as const, place: '서울 성수 3층' }, '서울 성수 3층'],
    // From before there was a format.
    [{ format: null, place: null }, null],
  ])('describes %o', (interview, text) => {
    expect(describePlace(interview)).toBe(text)
  })
})
