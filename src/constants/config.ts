export const ROLE = {
  researcher: 'RESEARCHER',
  participant: 'PARTICIPANT',
} as const;

// 회원가입을 마치지 않은 임시 사용자의 세션에 넣는 토큰 값. 백엔드에서 유효한 토큰이 아니다.
export const TEMP_TOKEN = 'temp-token';

export const LOGIN_PROVIDER = {
  google: 'GOOGLE',
  naver: 'NAVER',
} as const;

export const TIME_REQUIRED = [
  'LESS_30M',
  'ABOUT_30M',
  'ABOUT_1H',
  'ABOUT_1H30M',
  'ABOUT_2H',
  'ABOUT_2H30M',
  'ABOUT_3H',
  'ABOUT_3H30M',
  'ABOUT_4H',
] as const;

export const VALID_EMAIL_TLDS = [
  'com',
  'net',
  'org',
  'io',
  'co',
  'kr',
  'ac.kr',
  'edu',
  'ac.uk',
  'edu.au',
  'ewhain.net',
];
