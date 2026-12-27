/**
 * http(s) 주소인지 확인합니다.
 * 사용자 입력 URL 을 링크(href)로 쓰기 전에 javascript: 같은 실행 가능한 스킴을 걸러냅니다.
 */
export const isHttpUrl = (value: string) => {
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
};
