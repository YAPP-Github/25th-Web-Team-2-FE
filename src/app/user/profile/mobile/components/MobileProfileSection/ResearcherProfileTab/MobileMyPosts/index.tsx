import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { overlay } from 'overlay-kit';
import { useRef } from 'react';


import IntersectionObserverScroll from '@common/IntersectionObserverScroll';
import Icon from '@components/Icon';
import MobileNotReadyModal from '@components/MobileNotReadyModal';
import { HIDE_MODAL_COOKIE_KEYS } from '@constants/cookie';
import useOverlay from '@hooks/useOverlay';
import { useToast } from '@hooks/useToast';
import { getHideModalCookie } from '@lib/cookies';
import useMyPostsInfiniteQuery from '@my-posts/hooks/useMyPostsInfiniteQuery';
import { colors } from '@styles/colors';
import { isMobile } from '@utils/deviceType';

import AllMenuBottomSheet from './AllMenuBottomSheet';
import EmptyMyPosts from './EmptyMyPosts';
import {
  contentArea,
  contentWrapper,
  listItem,
  menuArea,
  myPostsLayout,
  postTitle,
  postViews,
  recruitStatusBadge,
  viewsArea,
} from './MobileMyPosts.css';

// NOTE: Toast를 바텀시트 내부에서 띄우면 페이지에 보이지 않는 문제로 인해 상위에서 주입
const MobileMyPosts = () => {
  const router = useRouter();
  const { data, fetchNextPage, hasNextPage, isFetching, isFetched } = useMyPostsInfiniteQuery();
  const { open, close: closeBottomSheet } = useOverlay();
  const toast = useToast();

  const observerRef = useRef<HTMLDivElement>(null);

  const posts = data?.pages.flatMap((page) => page.content) ?? [];

  const handleClickEditPost = (postId: string) => {
    closeBottomSheet();

    const shouldSkipModal = getHideModalCookie(HIDE_MODAL_COOKIE_KEYS.edit);

    if (shouldSkipModal) {
      router.push(`/edit/${postId}`);
    } else {
      overlay.open(({ isOpen, unmount }) => (
        <MobileNotReadyModal
          menu="edit"
          isOpen={isOpen}
          onOpenChange={(isModalOpen) => {
            if (!isModalOpen) unmount();
          }}
          editPostId={postId}
        />
      ));
    }
  };

  const handleClickMenu = (postId: string) => {
    open(() => (
      <AllMenuBottomSheet
        onClose={closeBottomSheet}
        postId={postId}
        handleClickEditPost={handleClickEditPost}
        onRecruitComplete={{
          onSuccess: () => {
            toast.open({ message: '모집 완료 처리되었습니다.' });
          },
          onError: () => {
            toast.error({
              message: '모집 완료 처리를 실패하였습니다. 잠시 후 다시 시도해주세요.',
            });
          },
        }}
        onDelete={{
          onSuccess: () => {
            toast.open({ message: '공고를 삭제하였습니다.' });
          },
          onError: () => {
            toast.error({ message: '공고 삭제를 실패하였습니다. 잠시 후 다시 시도해주세요.' });
          },
        }}
      />
    ));
  };

  if (posts.length === 0 && isFetched) {
    return <EmptyMyPosts />;
  }

  return (
    <>
      <IntersectionObserverScroll
        observerRef={observerRef}
        fetchNextPage={fetchNextPage}
        enabled={isMobile() && !isFetching && hasNextPage}
      >
        <ul className={myPostsLayout}>
          {posts.map((post) => (
            <li key={post.experimentPostId} className={listItem}>
              <div className={viewsArea}>
                <Icon icon="Eye" width={18} height={18} color={colors.icon02} />
                <span className={postViews}>{post.views}</span>
              </div>

              <button className={menuArea} onClick={() => handleClickMenu(post.experimentPostId)}>
                <Icon icon="AllMenu" width={20} height={20} />
              </button>

              <Link href={`/post/${post.experimentPostId}`} className={contentArea}>
                <div className={contentWrapper}>
                  {!post.recruitStatus && <span className={recruitStatusBadge}>모집 완료</span>}
                  <span className={postTitle}>{post.title}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </IntersectionObserverScroll>
    </>
  );
};

export default MobileMyPosts;
