'use client';

import { usePathname } from 'next/navigation';
import { overlay, OverlayProvider } from 'overlay-kit';
import { PropsWithChildren, useEffect, useLayoutEffect, useRef } from 'react';

// 서버에서는 layout effect 를 쓸 수 없으므로 분기한다.
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * overlay-kit 으로 여는 오버레이(모달)를 그리는 Provider
 *
 * overlay-kit 은 페이지 이동을 알지 못하므로, 경로(pathname)가 바뀌면 열려 있던 오버레이를 모두 제거한다.
 * - 새 페이지가 마운트 직후 useEffect 에서 여는 오버레이까지 지우지 않도록 layout effect 에서 정리한다.
 * - 쿼리 파라미터만 바뀌는 이동(`?step=` 퍼널)에는 반응하지 않는다. 그런 화면에서 여는 오버레이는 닫힘 경로마다 unmount 를 호출해야 한다.
 */
const ModalOverlayProvider = ({ children }: PropsWithChildren) => {
  const pathname = usePathname();
  const previousPathname = useRef(pathname);

  useIsomorphicLayoutEffect(() => {
    if (previousPathname.current === pathname) return;

    previousPathname.current = pathname;
    overlay.unmountAll();
  }, [pathname]);

  return <OverlayProvider>{children}</OverlayProvider>;
};

export default ModalOverlayProvider;
