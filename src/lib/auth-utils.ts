import type { NextAuthOptions, Session } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { signIn, signOut } from 'next-auth/react';

import { LoginProvider, Role } from '@/types/user';
import { TEMP_TOKEN } from '@constants/config';

import { getAbsoluteExpiresAt, isSessionExpired, SESSION_MAX_AGE_SEC } from './sessionExpiry';
import { SESSION_STORAGE_KEYS, sessionStorageManager } from './sessionStorageManager';

interface LoginWithCredentialsParams {
  accessToken: string;
  refreshToken: string;
  role: string;
}

interface JoinWithCredentialsParams {
  oauthEmail: string;
  role: string;
  provider: string;
}

// 로그인 처리 함수
export const loginWithCredentials = async ({
  accessToken,
  refreshToken,
  role,
}: LoginWithCredentialsParams) => {
  await signIn('credentials', {
    accessToken,
    refreshToken,
    role,
    redirect: false,
  });
};

// 회원가입 임시 로그인 처리 함수
export const joinWithCredentials = async ({
  oauthEmail,
  role,
  provider,
}: JoinWithCredentialsParams) => {
  await signIn('credentials', {
    accessToken: TEMP_TOKEN,
    refreshToken: TEMP_TOKEN,
    role,
    isTempUser: 'true',
    redirect: false,
    oauthEmail,
    provider,
  });
};

// 로그아웃 처리 함수
export const logout = async () => {
  await signOut({ callbackUrl: '/' });
};

// 세션 만료로 인한 로그아웃 처리 함수
// 로그인 화면으로 이동하며, 이동 후 안내 토스트를 띄울 수 있도록 표시를 남긴다. (LoginError 에서 사용)
export const logoutBySessionExpired = async () => {
  sessionStorageManager.set(SESSION_STORAGE_KEYS.sessionExpiredNotice, true);
  await signOut({ callbackUrl: '/login' });
};

export const isUnauthorizedUser = (session?: Session | null) => {
  return Boolean(session?.isTempUser) && session?.accessToken === TEMP_TOKEN;
};

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        accessToken: { label: 'accessToken', type: 'text' },
        refreshToken: { label: 'refreshToken', type: 'text' },
        role: { label: 'role', type: 'text' },
        isTempUser: { label: 'isTempUser', type: 'text' },
        oauthEmail: { label: 'oauthEmail', type: 'text' },
        provider: { label: 'provider', type: 'text' },
      },
      async authorize(credentials) {
        if (!credentials?.accessToken || !credentials?.refreshToken || !credentials?.role) {
          return null;
        }

        // 이미 인증 정보가 있는 경우 그대로 반환
        return {
          id: 'id', // 필수 반환값
          accessToken: credentials.accessToken,
          refreshToken: credentials.refreshToken,
          role: credentials.role as Role,
          isTempUser: credentials.isTempUser === 'true',
          oauthEmail: credentials.oauthEmail,
          provider: credentials.provider as LoginProvider,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      // 초기 로그인 시 토큰에 사용자 정보 추가
      if (user) {
        token.accessToken = user.accessToken;
        token.refreshToken = user.refreshToken;
        token.role = user.role;

        if (user.isTempUser && user.oauthEmail && user.provider) {
          token.isTempUser = user.isTempUser;
          token.oauthEmail = user.oauthEmail;
          token.provider = user.provider;
        }

        // NOTE: token.exp 는 next-auth 가 인코딩할 때마다 session.maxAge 로 덮어쓰므로 별도 클레임에 저장한다.
        token.absoluteExpiresAt = getAbsoluteExpiresAt(Boolean(user.isTempUser));
      }

      // useSession의 update 트리거 시 토큰 정보 갱신
      if (trigger === 'update' && session) {
        if (session.accessToken) token.accessToken = session.accessToken;
        if (session.refreshToken) token.refreshToken = session.refreshToken;
        if (session.role) token.role = session.role;
        return token;
      }

      return token;
    },
    async session({ session, token }) {
      // 로그인 후 유지 시간이 지난 세션은 토큰 정보를 내려주지 않아 비로그인으로 취급되게 한다.
      if (isSessionExpired(token)) {
        return session;
      }

      // 세션에 토큰 정보 추가
      session.accessToken = token.accessToken;
      session.refreshToken = token.refreshToken;
      session.role = token.role;

      // 임시 사용자 플래그 추가
      if (token.isTempUser && token.oauthEmail && token.provider) {
        session.isTempUser = token.isTempUser;
        session.oauthEmail = token.oauthEmail;
        session.provider = token.provider;
      }

      return session;
    },
  },
  session: {
    strategy: 'jwt',
    maxAge: SESSION_MAX_AGE_SEC,
  },
};
