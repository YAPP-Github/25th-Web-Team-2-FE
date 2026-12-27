'use client';

import { useQueryClient } from '@tanstack/react-query';
import { PropsWithChildren, useEffect } from 'react';

import { useToast } from '@hooks/useToast';
import { SESSION_STORAGE_KEYS, sessionStorageManager } from '@lib/sessionStorageManager';

const LoginError = ({ children }: PropsWithChildren) => {
  const queryClient = useQueryClient();
  const toast = useToast();

  useEffect(() => {
    const storedErrorMessage = queryClient.getQueryData<string>(['loginError']);

    if (storedErrorMessage) {
      toast.error({ message: storedErrorMessage, duration: 2000 });
      queryClient.removeQueries({ queryKey: ['loginError'] });
    }
  }, [queryClient, toast]);

  // 세션 만료로 자동 로그아웃되어 넘어온 경우 안내
  useEffect(() => {
    if (sessionStorageManager.get(SESSION_STORAGE_KEYS.sessionExpiredNotice)) {
      toast.error({ message: '로그인 세션이 만료되었어요. 다시 로그인해 주세요', duration: 2000 });
      sessionStorageManager.remove(SESSION_STORAGE_KEYS.sessionExpiredNotice);
    }
  }, [toast]);

  return <>{children}</>;
};

export default LoginError;
