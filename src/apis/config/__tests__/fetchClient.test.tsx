import { render } from '@testing-library/react';
import type { Session } from 'next-auth';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import CustomQueryClientProvider from '@/providers/CustomQueryClientProvider';

import { createSSRFetchClient, fetchClient } from '../fetchClient';

const sessionStore = vi.hoisted((): { current: Session | null } => ({ current: null }));

vi.mock('next-auth/react', () => ({
  getSession: vi.fn(async () => sessionStore.current),
  useSession: vi.fn(() => ({
    data: sessionStore.current,
    status: sessionStore.current ? 'authenticated' : 'unauthenticated',
  })),
  // signIn 성공 시 next-auth 가 세션을 다시 불러오는 동작을 흉내낸다.
  signIn: vi.fn(async (_provider: string, options: { accessToken: string; refreshToken: string }) => {
    if (!sessionStore.current) return;

    sessionStore.current = {
      ...sessionStore.current,
      accessToken: options.accessToken,
      refreshToken: options.refreshToken,
    };
  }),
  signOut: vi.fn(),
}));

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const fetchMock = vi.fn<typeof fetch>();

const getRequestHeaders = (callIndex: number) =>
  new Headers(fetchMock.mock.calls[callIndex][1]?.headers);

// 페이지 진입 시점에 루트 레이아웃이 내려준 세션. 토큰이 재발급되어도 이 값은 바뀌지 않는다.
const SESSION_AT_PAGE_LOAD: Session = {
  expires: '2099-01-01T00:00:00.000Z',
  accessToken: 'old-access',
  refreshToken: 'old-refresh',
  role: 'RESEARCHER',
};

const renderApp = () =>
  render(
    <CustomQueryClientProvider session={SESSION_AT_PAGE_LOAD}>
      <div />
    </CustomQueryClientProvider>,
  );

describe('로그인한 사용자의 브라우저 요청', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    sessionStore.current = { ...SESSION_AT_PAGE_LOAD };
  });

  it('액세스 토큰이 만료된 채로 요청하면 토큰을 재발급받아 같은 요청을 성공시킨다.', async () => {
    // given
    renderApp();
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ code: 'AU0003', message: 'expired' }, 401))
      .mockResolvedValueOnce(
        jsonResponse({
          accessToken: 'new-access',
          refreshToken: 'new-refresh',
          memberInfo: { role: 'RESEARCHER' },
        }),
      )
      .mockResolvedValueOnce(jsonResponse({ content: [] }));

    // when
    const result = await fetchClient.get('/v1/experiment-posts/my-posts');

    // then
    expect(result).toEqual({ content: [] });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(getRequestHeaders(0).get('Authorization')).toBe('Bearer old-access');
    expect(getRequestHeaders(2).get('Authorization')).toBe('Bearer new-access');
  });

  it('토큰 재발급 이후 다른 화면으로 이동해 요청하면 재발급 없이 새 토큰으로 보낸다.', async () => {
    // given
    sessionStore.current = {
      ...SESSION_AT_PAGE_LOAD,
      accessToken: 'new-access',
      refreshToken: 'new-refresh',
    };
    renderApp();
    fetchMock.mockResolvedValueOnce(jsonResponse({ content: [] }));

    // when
    await fetchClient.get('/v1/experiment-posts/my-posts');

    // then
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(getRequestHeaders(0).get('Authorization')).toBe('Bearer new-access');
  });

  it('공고를 등록하면 요청 본문과 함께 액세스 토큰을 보낸다.', async () => {
    // given
    renderApp();
    fetchMock.mockResolvedValueOnce(jsonResponse({ postInfo: { experimentPostId: '1' } }));

    // when
    await fetchClient.post('/v1/experiment-posts', { body: { title: '실험 참여자 모집' } });

    // then
    expect(getRequestHeaders(0).get('Authorization')).toBe('Bearer old-access');
    expect(getRequestHeaders(0).get('Content-Type')).toBe('application/json');
  });
});

describe('서버 렌더링 중 요청', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('로그인한 사용자가 공고 상세에 진입하면 액세스 토큰과 함께 조회한다.', async () => {
    // given
    fetchMock.mockResolvedValueOnce(jsonResponse({ experimentPostId: '1' }));
    const ssrFetchClient = createSSRFetchClient('server-token');

    // when
    await ssrFetchClient.post('/v1/experiment-posts/1/details');

    // then
    expect(getRequestHeaders(0).get('Authorization')).toBe('Bearer server-token');
  });

  it('공고 목록처럼 인증이 필요 없는 요청에는 액세스 토큰을 보내지 않는다.', async () => {
    // given
    fetchMock.mockResolvedValueOnce(jsonResponse({ content: [] }));
    const ssrFetchClient = createSSRFetchClient('server-token');

    // when
    await ssrFetchClient.get('/v1/experiment-posts/search?count=15', { requireAuth: false });

    // then
    expect(getRequestHeaders(0).get('Authorization')).toBeNull();
  });
});
