import type { JWT } from 'next-auth/jwt';

// 로그인 세션 유지 시간: 24시간
export const SESSION_MAX_AGE_SEC = 24 * 60 * 60;

// 임시 사용자(회원가입 진행 중) 세션 유지 시간: 15분
export const TEMP_USER_MAX_AGE_SEC = 15 * 60;

/**
 * 로그인 시점 기준 절대 만료 시각(초)
 * next-auth 의 exp 는 활동할 때마다 연장되므로, 연장되지 않는 만료 시각을 따로 둔다.
 */
export const getAbsoluteExpiresAt = (isTempUser: boolean) => {
  const currentTimeSec = Math.floor(Date.now() / 1000);
  return currentTimeSec + (isTempUser ? TEMP_USER_MAX_AGE_SEC : SESSION_MAX_AGE_SEC);
};

/**
 * 세션 만료 여부
 * 쿠키 만료(exp)와 로그인 시점 기준 절대 만료(absoluteExpiresAt) 중 하나라도 지나면 만료로 본다.
 */
export const isSessionExpired = (token: Pick<JWT, 'exp' | 'absoluteExpiresAt'>) => {
  const currentTimeSec = Math.floor(Date.now() / 1000);
  const expiresAt = token.absoluteExpiresAt
    ? Math.min(token.exp, token.absoluteExpiresAt)
    : token.exp;

  return expiresAt < currentTimeSec;
};
