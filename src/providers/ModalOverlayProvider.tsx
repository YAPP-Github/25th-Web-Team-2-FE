'use client';

import { usePathname } from 'next/navigation';
import { overlay, OverlayProvider } from 'overlay-kit';
import { PropsWithChildren, useEffect, useRef } from 'react';

/**
 * overlay-kit 으로 여는 오버레이(모달)를 그리는 Provider
 * overlay-kit 은 페이지 이동을 알지 못하므로, 경로가 바뀌면 열려 있던 오버레이를 모두 제거한다.
 */
const ModalOverlayProvider = ({ children }: PropsWithChildren) => {
  const pathname = usePathname();
  const previousPathname = useRef(pathname);

  useEffect(() => {
    if (previousPathname.current === pathname) return;

    previousPathname.current = pathname;
    overlay.unmountAll();
  }, [pathname]);

  return <OverlayProvider>{children}</OverlayProvider>;
};

export default ModalOverlayProvider;
