import { overlay } from 'overlay-kit';

import ConfirmModal from '@common/Modal/ConfirmModal';
import Toggle from '@common/Toggle';
import useDeleteExperimentPostMutation from '@my-posts/hooks/useDeleteExperimentPostMutation';
import useMyPostsInfiniteQuery from '@my-posts/hooks/useMyPostsInfiniteQuery';
import useUpdateRecruitStatusInfiniteMutation from '@my-posts/hooks/useUpdateRecruitStatusInfiniteMutation';
import { colors } from '@styles/colors';

import { deleteButton, divider, listBottomSheetLayout, listItem } from './AllMenuBottomSheet.css';

const PAGE_SIZE = 10;

interface AllMenuBottomSheetProps {
  onClose: () => void;
  postId: string;
  handleClickEditPost: (postId: string) => void;
  onRecruitComplete?: { onSuccess?: () => void; onError?: () => void };
  onDelete?: { onSuccess?: () => void; onError?: () => void };
}

const AllMenuBottomSheet = ({
  onClose,
  postId,
  handleClickEditPost,
  onRecruitComplete,
  onDelete,
}: AllMenuBottomSheetProps) => {
  const { mutate: updateRecruitStatus } = useUpdateRecruitStatusInfiniteMutation();
  const { mutate: deletePost } = useDeleteExperimentPostMutation();
  const { data } = useMyPostsInfiniteQuery();

  const posts = data?.pages?.flatMap((page) => page.content) ?? [];
  const currentRecruitStatus =
    posts.find((post) => post.experimentPostId === postId)?.recruitStatus ?? false;

  const handleRecruitComplete = async () => {
    const isConfirmed = await overlay.openAsync<boolean>(({ isOpen, close, unmount }) => (
      <ConfirmModal
        isMobile
        isOpen={isOpen}
        onOpenChange={(open) => {
          if (!open) {
            close(false);
            unmount();
          }
        }}
        confirmTitle={`모집 완료를 누르면\n다시 모집 상태를 바꿀 수 없어요`}
        cancelText="닫기"
        confirmText="변경하기"
        onConfirm={() => close(true)}
      />
    ));

    if (!isConfirmed) return;

    updateRecruitStatus(
      { postId, params: { count: PAGE_SIZE, order: 'DESC' } },
      {
        onSuccess: () => {
          onRecruitComplete?.onSuccess?.();
        },
        onError: () => {
          onRecruitComplete?.onError?.();
        },
      },
    );
  };

  const handleDeletePost = async () => {
    const isConfirmed = await overlay.openAsync<boolean>(({ isOpen, close, unmount }) => (
      <ConfirmModal
        isMobile
        isOpen={isOpen}
        onOpenChange={(open) => {
          if (!open) {
            close(false);
            unmount();
          }
        }}
        confirmTitle="정말 삭제하시겠어요?"
        descriptionText="공고를 삭제하면 다시 되돌릴 수 없어요"
        descriptionTextColor={colors.text03}
        cancelText="닫기"
        confirmText="삭제하기"
        confirmButtonColor={colors.field09}
        onConfirm={() => close(true)}
      />
    ));

    if (!isConfirmed) return;

    deletePost(
      { postId },
      {
        onSuccess: () => {
          onDelete?.onSuccess?.();
          onClose();
        },
        onError: () => {
          onDelete?.onError?.();
        },
      },
    );
  };

  return (
    <section className={listBottomSheetLayout}>
      <div className={listItem}>
        <span>모집 중</span>
        <Toggle
          value={currentRecruitStatus}
          onChange={handleRecruitComplete}
          disabled={!currentRecruitStatus}
        />
      </div>
      <button className={listItem} onClick={() => handleClickEditPost(postId)}>
        글 수정하기
      </button>
      <span className={divider} />
      <button className={`${listItem} ${deleteButton}`} onClick={handleDeletePost}>
        삭제하기
      </button>
    </section>
  );
};

export default AllMenuBottomSheet;
