/**
 * 세션 만료로 자동 로그아웃된 뒤 로그인 화면에서 안내 토스트를 띄우기 위한 표시
 * 페이지가 새로 로드되어도 한 번은 전달되어야 하고, 탭을 닫으면 남지 않아야 하므로 sessionStorage 를 사용한다.
 */
const SESSION_EXPIRED_NOTICE_KEY = 'SESSION_EXPIRED_NOTICE';

export const markSessionExpiredNotice = () => {
  sessionStorage.setItem(SESSION_EXPIRED_NOTICE_KEY, 'true');
};

// 표시가 있으면 지우고 true 를 반환한다.
export const consumeSessionExpiredNotice = () => {
  const hasNotice = sessionStorage.getItem(SESSION_EXPIRED_NOTICE_KEY) !== null;
  sessionStorage.removeItem(SESSION_EXPIRED_NOTICE_KEY);

  return hasNotice;
};
