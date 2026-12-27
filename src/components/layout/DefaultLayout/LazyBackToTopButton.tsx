'use client';

import dynamic from 'next/dynamic';

// NOTE: Next 15부터 Server Component에서는 `ssr: false` dynamic import를 쓸 수 없어 Client Component로 분리한다.
const LazyBackToTopButton = dynamic(() => import('@common/Button/BackToTopButton'), {
  ssr: false,
});

export default LazyBackToTopButton;
