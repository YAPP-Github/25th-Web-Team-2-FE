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

  it('로그인한 사용자의 세션은 로그인 후 24시간 동안 유지된다.', () => {
    const absoluteExpiresAt = getAbsoluteExpiresAt(false);

    // 계속 이용해 쿠키 만료(exp)가 연장된 상태
    vi.setSystemTime((SIGN_IN_TIME_SEC + 23 * HOUR) * 1000);
    expect(isSessionExpired({ exp: SIGN_IN_TIME_SEC + 47 * HOUR, absoluteExpiresAt })).toBe(false);

    vi.setSystemTime((SIGN_IN_TIME_SEC + 25 * HOUR) * 1000);
    expect(isSessionExpired({ exp: SIGN_IN_TIME_SEC + 49 * HOUR, absoluteExpiresAt })).toBe(true);
  });

  it('회원가입 진행 중인 임시 사용자의 세션은 15분 동안 유지된다.', () => {
    const absoluteExpiresAt = getAbsoluteExpiresAt(true);
    const exp = SIGN_IN_TIME_SEC + 24 * HOUR;

    vi.setSystemTime((SIGN_IN_TIME_SEC + 14 * MINUTE) * 1000);
    expect(isSessionExpired({ exp, absoluteExpiresAt })).toBe(false);

    vi.setSystemTime((SIGN_IN_TIME_SEC + 16 * MINUTE) * 1000);
    expect(isSessionExpired({ exp, absoluteExpiresAt })).toBe(true);
  });

  it('배포 전에 로그인해 절대 만료 시각이 없는 세션은 쿠키 만료 시각을 따른다.', () => {
    const exp = SIGN_IN_TIME_SEC + 1 * HOUR;

    vi.setSystemTime((SIGN_IN_TIME_SEC + 59 * MINUTE) * 1000);
    expect(isSessionExpired({ exp })).toBe(false);

    vi.setSystemTime((SIGN_IN_TIME_SEC + 61 * MINUTE) * 1000);
    expect(isSessionExpired({ exp })).toBe(true);
  });
});
