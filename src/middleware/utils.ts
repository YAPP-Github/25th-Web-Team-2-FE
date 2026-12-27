import { NextRequest, NextResponse } from 'next/server';
import { JWT } from 'next-auth/jwt';

import { isSessionExpired } from '@lib/sessionExpiry';

/**
 * 디바이스 타입 감지 함수
 */
export function getDeviceType(userAgent: string): 'desktop' | 'mobile' {
  const mobileRegex = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i;
  return mobileRegex.test(userAgent) ? 'mobile' : 'desktop';
}

/**
 * 로그인 페이지로 리다이렉트
 */
export const goToLogin = (request: NextRequest) => {
  return NextResponse.redirect(new URL('/login', request.url));
};

/**
 * 홈 페이지로 리다이렉트
 */
export const goToHome = (request: NextRequest) => {
  return NextResponse.redirect(new URL('/home', request.url));
};

/**
 * 토큰 만료 체크
 */
export const isExpiredToken = (token: JWT) => isSessionExpired(token);

const AUTH_COOKIE_NAMES = ['session-token', 'csrf-token', 'callback-url'].map(
  (name) => `next-auth.${name}`,
);

// HTTPS 환경에서 next-auth 가 붙이는 쿠키 접두사
const SECURE_COOKIE_PREFIXES = ['__Secure-', '__Host-'];

/**
 * Next-Auth 관련 모든 쿠키 삭제
 */
export const clearAuthCookies = (request: NextRequest, response: NextResponse) => {
  AUTH_COOKIE_NAMES.forEach((cookieName) => {
    if (request.cookies.has(cookieName)) {
      response.cookies.delete(cookieName);
    }

    SECURE_COOKIE_PREFIXES.forEach((prefix) => {
      const secureCookieName = `${prefix}${cookieName}`;

      if (request.cookies.has(secureCookieName)) {
        // 접두사 쿠키는 Secure, Path=/ 속성이 없으면 브라우저가 Set-Cookie 를 무시한다.
        response.cookies.set({
          name: secureCookieName,
          value: '',
          path: '/',
          secure: true,
          expires: new Date(0),
        });
      }
    });
  });
};

/**
 * 디바이스 경로가 pathname에 존재하는지 확인
 */
export const hasDevicePath = (pathname: string, basePath: string) => {
  const devicePathRegex = new RegExp(`^/${basePath}/(mobile|desktop)(/.*)?$`);
  return devicePathRegex.test(pathname);
};

/**
 * 디바이스 경로로 rewrite
 */
export const rewriteToDevicePath = (request: NextRequest, basePath: string, pathname: string) => {
  const url = request.nextUrl.clone();
  const userAgent = request.headers.get('user-agent') || '';
  const deviceType = getDeviceType(userAgent);

  const segments = pathname.split('/').filter(Boolean);
  const basePathCount = basePath.split('/').filter(Boolean).length;
  const isMorePath = segments.length > basePathCount;

  const restPath = isMorePath ? `/${segments.slice(basePathCount).join('/')}` : '';
  const newPathname = `/${basePath}/${deviceType}${restPath}`;

  url.pathname = newPathname;
  return NextResponse.rewrite(url);
};
