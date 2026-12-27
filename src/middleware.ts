import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

import { authHandler } from './middleware/handlers/authHandler';
import { handlerMap } from './middleware/handlers/handlerMap';
import { clearAuthCookies, isExpiredToken } from './middleware/utils';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const sessionToken = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });

  // 인증 체크 먼저 수행
  const authResult = authHandler(request, sessionToken);
  if (authResult) {
    return authResult;
  }

  // 만료된 세션은 비로그인으로 취급하고 쿠키를 정리한다.
  const isExpired = sessionToken !== null && isExpiredToken(sessionToken);
  const token = isExpired ? null : sessionToken;

  // 경로에 매칭되는 핸들러 실행
  const matched = handlerMap.find(({ test }) => test(pathname));
  const response = matched?.handler(request, token) ?? NextResponse.next();

  if (isExpired) {
    clearAuthCookies(request, response);
  }

  return response;
}

// 미들웨어가 실행될 경로 지정
export const config = {
  matcher: [
    '/',
    '/join/:path*',
    '/login',
    '/my-posts/:path*',
    '/user/profile/:path*',
    '/user/leave/:path*',
    '/post/:path*',
    '/upload/:path*',
    '/edit/:path*',
  ],
};
