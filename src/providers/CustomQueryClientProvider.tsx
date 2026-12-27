import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { Session } from 'next-auth';
import { useSession } from 'next-auth/react';

import { fetchClient } from '@apis/config/fetchClient';
import { TEMP_TOKEN } from '@constants/config';
import { getQueryClient } from '@lib/getQueryClient';

const CustomQueryClientProvider = ({
  children,
  session,
}: {
  children: React.ReactNode;
  session: Session | null;
}) => {
  const queryClient = getQueryClient();

  // NOTE: 서버에서 내려준 session prop 은 토큰 재발급 후에도 바뀌지 않으므로 최신 세션을 우선 사용한다.
  const { data: latestSession, status } = useSession();
  const accessToken = (status === 'loading' ? session : latestSession)?.accessToken;

  const isClient = typeof window !== 'undefined';

  // 임시 사용자의 토큰은 백엔드에서 거부되므로 붙이지 않는다.
  if (isClient && accessToken && accessToken !== TEMP_TOKEN) {
    // 요청에 명시된 Authorization(재발급 후 재시도 등)이 있으면 그 값을 유지한다.
    fetchClient.onRequest((config) => ({
      ...config,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ...config.headers,
      },
    }));
  }

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
};

export default CustomQueryClientProvider;
