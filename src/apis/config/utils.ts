import { getServerSession } from 'next-auth';
import { getSession } from 'next-auth/react';

import { authOptions, loginWithCredentials, logoutBySessionExpired } from '@lib/auth-utils';

import { createBaseFetchClient, FetchProps, RequestProps } from './createBaseFetchClient';
import { AuthError, CustomError } from './error';
import { AuthErrorCode } from './types';
import { updateAccessToken } from '../login';


export const isAuthError = (code: string) => {
  return (
    code === 'AU0001' ||
    code === 'AU0002' ||
    code === 'AU0003' ||
    code === 'AU0004' ||
    code === 'AU0005'
  );
};

export const getSessionRefreshToken = async () => {
  const isServer = typeof window === 'undefined';

  try {
    if (isServer) {
      const session = await getServerSession(authOptions);
      return {
        refreshToken: session?.refreshToken || null,
        isTempUser: session?.isTempUser || null,
      };
    } else {
      const session = await getSession();
      return {
        refreshToken: session?.refreshToken || null,
        isTempUser: session?.isTempUser || null,
      };
    }
  } catch (_) {
    return {
      refreshToken: null,
      isTempUser: null,
    };
  }
};

export const retryLogin = async <T>({
  fetchClient,
  config,
  code,
  status,
  url,
}: {
  fetchClient: ReturnType<typeof createBaseFetchClient>;
  config: RequestProps;
  code: AuthErrorCode;
  status: number;
  url: string;
}): Promise<T> => {
  try {
    if (config.isRetry) {
      throw new CustomError({
        status,
        code,
      });
    }

    const { refreshToken, isTempUser } = await getSessionRefreshToken();

    if (!refreshToken || isTempUser) {
      throw new CustomError({
        status,
        code,
      });
    }

    const userInfo = await updateAccessToken(refreshToken).catch(async (error) => {
      // 리프레시 토큰이 거부되면 세션을 이어갈 수 없으므로 로그아웃 후 로그인 화면으로 보낸다.
      if (error instanceof AuthError && typeof window !== 'undefined') {
        await logoutBySessionExpired();
      }

      throw error;
    });

    await loginWithCredentials({
      accessToken: userInfo.accessToken,
      refreshToken: userInfo.refreshToken,
      role: userInfo.memberInfo.role,
    });

    return fetchClient.request<T>(url, {
      ...config,
      isRetry: true,
      headers: {
        ...config.headers,
        Authorization: `Bearer ${userInfo.accessToken}`,
      },
    });
  } catch (err) {
    if (err instanceof CustomError) {
      throw err;
    }

    const { status, code } = err as CustomError;
    throw new CustomError({
      status,
      code,
    });
  }
};

export const getDefaultHeader = (options: FetchProps) => {
  return options.body
    ? {
        'Content-Type': 'application/json',
        ...options.headers,
      }
    : options.headers;
};
