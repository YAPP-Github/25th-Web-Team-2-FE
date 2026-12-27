import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getAbsoluteExpiresAt, isSessionExpired } from './sessionExpiry';

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const SIGN_IN_TIME_SEC = Math.floor(new Date('2026-01-01T00:00:00.000Z').getTime() / 1000);

describe('세션 만료', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(SIGN_IN_TIME_SEC * 1000);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('로그인 후 23시간 동안 계속 이용 중인 사용자의 세션은 유지된다.', () => {
    // given
    const absoluteExpiresAt = getAbsoluteExpiresAt(false);
    const extendedCookieExp = SIGN_IN_TIME_SEC + 47 * HOUR;
    vi.setSystemTime((SIGN_IN_TIME_SEC + 23 * HOUR) * 1000);

    // when
    const isExpired = isSessionExpired({ exp: extendedCookieExp, absoluteExpiresAt });

    // then
    expect(isExpired).toBe(false);
  });

  it('계속 이용해 쿠키가 연장되어도 로그인 후 24시간이 지나면 세션이 만료된다.', () => {
    // given
    const absoluteExpiresAt = getAbsoluteExpiresAt(false);
    const extendedCookieExp = SIGN_IN_TIME_SEC + 49 * HOUR;
    vi.setSystemTime((SIGN_IN_TIME_SEC + 25 * HOUR) * 1000);

    // when
    const isExpired = isSessionExpired({ exp: extendedCookieExp, absoluteExpiresAt });

    // then
    expect(isExpired).toBe(true);
  });

  it('회원가입 진행 중인 임시 사용자의 세션은 14분이 지난 시점에는 유지된다.', () => {
    // given
    const absoluteExpiresAt = getAbsoluteExpiresAt(true);
    const cookieExp = SIGN_IN_TIME_SEC + 24 * HOUR;
    vi.setSystemTime((SIGN_IN_TIME_SEC + 14 * MINUTE) * 1000);

    // when
    const isExpired = isSessionExpired({ exp: cookieExp, absoluteExpiresAt });

    // then
    expect(isExpired).toBe(false);
  });

  it('회원가입 진행 중인 임시 사용자의 세션은 15분이 지나면 만료된다.', () => {
    // given
    const absoluteExpiresAt = getAbsoluteExpiresAt(true);
    const cookieExp = SIGN_IN_TIME_SEC + 24 * HOUR;
    vi.setSystemTime((SIGN_IN_TIME_SEC + 16 * MINUTE) * 1000);

    // when
    const isExpired = isSessionExpired({ exp: cookieExp, absoluteExpiresAt });

    // then
    expect(isExpired).toBe(true);
  });

  it('배포 전에 로그인해 절대 만료 시각이 없는 세션은 쿠키 만료 시각이 지나면 만료된다.', () => {
    // given
    const cookieExp = SIGN_IN_TIME_SEC + 1 * HOUR;
    vi.setSystemTime((SIGN_IN_TIME_SEC + 61 * MINUTE) * 1000);

    // when
    const isExpired = isSessionExpired({ exp: cookieExp });

    // then
    expect(isExpired).toBe(true);
  });
});
