// @vitest-environment node
import { NextRequest } from 'next/server';
import type { User } from 'next-auth';
import { decode, encode } from 'next-auth/jwt';
import type { JWT } from 'next-auth/jwt';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { authOptions } from '@lib/auth-utils';

import { middleware } from '../../middleware';

const SECRET = 'test-secret';
const SITE_URL = 'https://gradmeet.co.kr';
// HTTPS(운영) 환경에서 next-auth 가 사용하는 세션 쿠키 이름
const SESSION_COOKIE = '__Secure-next-auth.session-token';
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const SIGN_IN_TIME = new Date('2026-01-01T00:00:00.000Z').getTime();

const RESEARCHER: User = {
  id: 'id',
  accessToken: 'access-token',
  refreshToken: 'refresh-token',
  role: 'RESEARCHER',
};

// 소셜 로그인은 했지만 아직 회원가입을 마치지 않은 사용자
const TEMP_USER: User = {
  id: 'id',
  accessToken: 'temp-token',
  refreshToken: 'temp-token',
  role: 'RESEARCHER',
  isTempUser: true,
  oauthEmail: 'test@gmail.com',
  provider: 'GOOGLE',
};

const EMPTY_TOKEN: JWT = {
  accessToken: '',
  refreshToken: '',
  role: 'RESEARCHER',
  iat: 0,
  exp: 0,
  jti: '',
};

const encodeSessionCookie = (token: JWT) =>
  encode({ token, secret: SECRET, maxAge: authOptions.session?.maxAge });

const decodeSessionCookie = async (sessionCookie: string) => {
  const token = await decode({ token: sessionCookie, secret: SECRET });
  if (!token) throw new Error('세션 쿠키를 해석할 수 없습니다.');

  return token;
};

// 로그인 직후 발급되는 세션 쿠키
const signIn = async (user: User) => {
  const jwtCallback = authOptions.callbacks?.jwt;
  if (!jwtCallback) throw new Error('jwt 콜백이 정의되어 있지 않습니다.');

  const token = await jwtCallback({
    token: { ...EMPTY_TOKEN },
    user,
    account: null,
    trigger: 'signIn',
  });

  return encodeSessionCookie(token);
};

// 사용자가 서비스를 계속 이용하면 next-auth 가 세션 쿠키를 다시 발급해 만료를 연장한다.
const keepUsingService = async (sessionCookie: string) =>
  encodeSessionCookie(await decodeSessionCookie(sessionCookie));

// 서버 컴포넌트가 getServerSession 으로 받는 세션
const getSessionOnServer = async (sessionCookie: string) => {
  const sessionCallback = authOptions.callbacks?.session;
  if (!sessionCallback) throw new Error('session 콜백이 정의되어 있지 않습니다.');

  return sessionCallback({
    session: { expires: '2099-01-01T00:00:00.000Z' },
    token: await decodeSessionCookie(sessionCookie),
    user: { ...RESEARCHER, email: 'test@gmail.com', emailVerified: null },
    newSession: undefined,
    trigger: 'update',
  });
};

const visit = (path: string, sessionCookie: string) =>
  middleware(
    new NextRequest(new URL(path, SITE_URL), {
      headers: { cookie: `${SESSION_COOKIE}=${sessionCookie}` },
    }),
  );

const isSessionCookieCleared = (response: Response) =>
  response.headers
    .getSetCookie()
    .some(
      (cookie) =>
        cookie.startsWith(`${SESSION_COOKIE}=;`) &&
        /;\s*Secure/i.test(cookie) &&
        /;\s*Path=\//i.test(cookie),
    );

beforeEach(() => {
  vi.stubEnv('NEXTAUTH_SECRET', SECRET);
  vi.stubEnv('NEXTAUTH_URL', SITE_URL);
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(SIGN_IN_TIME);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('로그인한 사용자의 세션', () => {
  // 로그인 후 hours 시간 동안 자리를 오래 비우지 않고 서비스를 이용한 상태
  const useServiceFor = async (hours: number) => {
    vi.setSystemTime(SIGN_IN_TIME);
    let sessionCookie = await signIn(RESEARCHER);

    for (let hour = 12; hour < hours; hour += 12) {
      vi.setSystemTime(SIGN_IN_TIME + hour * HOUR);
      sessionCookie = await keepUsingService(sessionCookie);
    }

    vi.setSystemTime(SIGN_IN_TIME + hours * HOUR);
    return sessionCookie;
  };

  it('1시간 넘게 자리를 비웠다 돌아와도 로그인이 유지된다.', async () => {
    // given
    const sessionCookie = await signIn(RESEARCHER);
    vi.setSystemTime(SIGN_IN_TIME + 3 * HOUR);

    // when
    const response = await visit('/my-posts', sessionCookie);

    // then
    expect(response.status).toBe(200);
    expect(response.headers.get('location')).toBeNull();
    expect(isSessionCookieCleared(response)).toBe(false);
  });

  it('로그인 후 23시간 동안 계속 이용 중이면 내 공고 페이지에 접근할 수 있다.', async () => {
    // given
    const sessionCookie = await useServiceFor(23);

    // when
    const response = await visit('/my-posts', sessionCookie);

    // then
    expect(response.status).toBe(200);
    expect(response.headers.get('location')).toBeNull();
  });

  it('계속 이용 중이어도 로그인 후 24시간이 지나면 내 공고 페이지에서 로그인 페이지로 이동한다.', async () => {
    // given
    const sessionCookie = await useServiceFor(25);

    // when
    const response = await visit('/my-posts', sessionCookie);

    // then
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe(`${SITE_URL}/login`);
    expect(isSessionCookieCleared(response)).toBe(true);
  });

  it('로그인 후 24시간이 지나 홈에 들어오면 홈은 그대로 보이고 세션 쿠키가 삭제된다.', async () => {
    // given
    const sessionCookie = await useServiceFor(25);

    // when
    const response = await visit('/', sessionCookie);

    // then
    expect(response.headers.get('x-middleware-rewrite')).toBe(`${SITE_URL}/home`);
    expect(isSessionCookieCleared(response)).toBe(true);
  });

  it('로그인 후 24시간이 지나면 서버 렌더링에서 만료된 액세스 토큰을 사용하지 않는다.', async () => {
    // given
    const validSessionCookie = await useServiceFor(23);
    const validSession = await getSessionOnServer(validSessionCookie);

    const expiredSessionCookie = await useServiceFor(25);

    // when
    const expiredSession = await getSessionOnServer(expiredSessionCookie);

    // then
    expect(validSession).toHaveProperty('accessToken', 'access-token');
    expect(expiredSession).not.toHaveProperty('accessToken');
    expect(expiredSession).not.toHaveProperty('role');
  });
});

describe('회원가입 진행 중인 임시 사용자의 세션', () => {
  it('회원가입 도중 이탈해 홈으로 이동하면 임시 세션 쿠키가 삭제된다.', async () => {
    // given
    const sessionCookie = await signIn(TEMP_USER);

    // when
    const response = await visit('/', sessionCookie);

    // then
    expect(response.headers.get('x-middleware-rewrite')).toBe(`${SITE_URL}/home`);
    expect(isSessionCookieCleared(response)).toBe(true);
  });

  it('15분 안에 회원가입을 이어가면 회원가입 페이지가 그대로 보인다.', async () => {
    // given
    const sessionCookie = await signIn(TEMP_USER);
    vi.setSystemTime(SIGN_IN_TIME + 14 * MINUTE);

    // when
    const response = await visit('/join', sessionCookie);

    // then
    expect(response.headers.get('x-middleware-rewrite')).toBe(`${SITE_URL}/join/desktop`);
    expect(isSessionCookieCleared(response)).toBe(false);
  });

  it('15분 넘게 방치한 뒤 회원가입을 이어가면 로그인 페이지로 이동하고 임시 세션 쿠키가 삭제된다.', async () => {
    // given
    const sessionCookie = await signIn(TEMP_USER);
    vi.setSystemTime(SIGN_IN_TIME + 16 * MINUTE);

    // when
    const response = await visit('/join', sessionCookie);

    // then
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe(`${SITE_URL}/login`);
    expect(isSessionCookieCleared(response)).toBe(true);
  });
});
