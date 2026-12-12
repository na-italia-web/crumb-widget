import { describe, test, expect } from 'vitest';
import { formatMeetingId, parseJoinDetails } from '@utils/virtualMeeting';

const ZOOM = 'https://zoom.us/j/12345678901';
const ZOOM_NO_ID = 'https://us02web.zoom.us/my/example';
const MEET = 'https://meet.google.com/abc-defg-hij';

describe('parseJoinDetails — meeting ID from the link', () => {
  test.each([
    ['https://zoom.us/j/12345678901', '12345678901'],
    ['https://us02web.zoom.us/j/1234567890?pwd=abc123', '1234567890'],
    ['https://zoom.us/j/123456789/', '123456789']
  ])('%s', (link, meetingId) => {
    expect(parseJoinDetails(link)).toEqual({ meetingId });
  });

  test.each([ZOOM_NO_ID, MEET, 'https://zoom.us/j/123', 'https://zoom.us/j/12345678901999', 'https://example.com/j/12345678901'])('none in %s', (link) => {
    expect(parseJoinDetails(link)).toEqual({});
  });
});

describe('parseJoinDetails — passcode', () => {
  test.each([
    ['Passcode: 987654', '987654'],
    ['passcode:LETMEIN', 'LETMEIN'],
    ['Password 999999', '999999'],
    ['  Passcode: aB3dE9 ', 'aB3dE9'],
    ['Passcode: a_b-c@1*', 'a_b-c@1*'],
    ['Contraseña: 1234', '1234'],
    ['Mot de passe : 1234', '1234'],
    ['Пароль: 1234', '1234'],
    ['パスコード：1234', '1234']
  ])('%s', (info, passcode) => {
    expect(parseJoinDetails(ZOOM, info)).toEqual({ meetingId: '12345678901', passcode });
  });

  test('is recognized for other providers too', () => {
    expect(parseJoinDetails(MEET, 'Password: 1234')).toEqual({ passcode: '1234' });
  });
});

describe('parseJoinDetails — meeting ID in the text', () => {
  test.each(['ID riunione: 123 4567 8901 Passcode: 987654', 'Meeting ID: 12345678901, Password: 987654', 'Meeting ID: 123 4567 8901\nPasscode: 987654', 'Zoom ID 123-4567-8901 / PW 987654'])(
    '%s',
    (info) => {
      expect(parseJoinDetails(ZOOM, info)).toEqual({ meetingId: '12345678901', passcode: '987654' });
      expect(parseJoinDetails(ZOOM_NO_ID, info)).toEqual({ meetingId: '12345678901', passcode: '987654' });
    }
  );

  test('ID alone', () => {
    expect(parseJoinDetails(ZOOM_NO_ID, 'Meeting ID: 123 4567 8901')).toEqual({ meetingId: '12345678901' });
  });
});

describe('parseJoinDetails — anything else is kept whole', () => {
  test.each([
    'Link on Telegram',
    'https://meet.google.com/abc-defg-hij',
    'Password required',
    'Passcode: ask the group',
    'Passcode: 987654.',
    'Passcode: 987654 (from 7 pm)',
    'Passcode: 987654 Phone: +39 06 1234567',
    'Open meeting. Passcode: 987654',
    'Passcode: info@example.org',
    'ID riunione: 999 9999 9999 Passcode: 987654',
    'ID 12 34',
    'Passcode:'
  ])('%s', (info) => {
    expect(parseJoinDetails(ZOOM, info)).toEqual({ meetingId: '12345678901', info });
  });

  test('a Zoom-looking ID on another provider', () => {
    const info = 'Meeting ID: 123 4567 8901';
    expect(parseJoinDetails(MEET, info)).toEqual({ info });
  });
});

describe('formatMeetingId', () => {
  test.each([
    ['12345678901', '123 4567 8901'],
    ['1234567890', '123 456 7890'],
    ['123456789', '123 456 789']
  ])('%s', (id, expected) => {
    expect(formatMeetingId(id)).toBe(expected);
  });
});
