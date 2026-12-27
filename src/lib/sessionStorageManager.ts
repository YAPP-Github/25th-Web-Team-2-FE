// 탭을 닫으면 사라져야 하는 값을 저장한다. 다시 방문해도 유지되어야 하는 값은 localStorageManager 를 사용한다.
export const SESSION_STORAGE_KEYS = {
  // 세션 만료로 자동 로그아웃된 뒤 로그인 화면에서 안내 토스트를 띄우기 위한 표시
  sessionExpiredNotice: 'SESSION_EXPIRED_NOTICE',
} as const;

type SessionStorageSchema = {
  [SESSION_STORAGE_KEYS.sessionExpiredNotice]: boolean;
};

type SessionStorageKey = keyof SessionStorageSchema;

class SessionStorageManager {
  set = <K extends SessionStorageKey>(key: K, value: SessionStorageSchema[K]) => {
    sessionStorage.setItem(key, JSON.stringify(value));
  };

  get = <K extends SessionStorageKey>(key: K): SessionStorageSchema[K] | null => {
    const raw = sessionStorage.getItem(key);
    if (raw == null) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  };

  remove = (key: SessionStorageKey) => {
    sessionStorage.removeItem(key);
  };

  clear = () => {
    sessionStorage.clear();
  };
}

export const sessionStorageManager = new SessionStorageManager();
