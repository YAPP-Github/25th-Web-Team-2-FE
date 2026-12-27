'use client';

import { useRouter } from 'next/navigation';
import { overlay } from 'overlay-kit';
import { useEffect } from 'react';


import ConfirmModal from '@common/Modal/ConfirmModal';
import MobileNotReadyModal from '@components/MobileNotReadyModal';
import { HIDE_MODAL_COOKIE_KEYS } from '@constants/cookie';
import useOverlay from '@hooks/useOverlay';
import { useToast } from '@hooks/useToast';
import { getHideModalCookie } from '@lib/cookies';
import { stopRecording } from '@lib/mixpanelClient';
import useDeleteExperimentPostMutation from '@my-posts/hooks/useDeleteExperimentPostMutation';
import { colors } from '@styles/colors';

import revalidateExperimentPosts from '../../../actions';
import { UseApplyMethodQueryResponse } from '../../../hooks/useApplyMethodQuery';
import { UseQueryExperimentDetailsAPIResponse } from '../../../hooks/useExperimentDetailsQuery';
import ExperimentPostMobileContentWrapper from '../ExperimentPostMobileContentWrapper';
import ExperimentPostMobileHeader from '../ExperimentPostMobileHeader';
import PostMenuBottomSheet from '../PostMenuBottomSheet';

interface ExperimentPostMobileContainerProps {
  postId: string;
  postDetailData: UseQueryExperimentDetailsAPIResponse;
  applyMethodData: UseApplyMethodQueryResponse;
}

const ExperimentPostMobileContainer = ({
  postId,
  postDetailData,
  applyMethodData,
}: ExperimentPostMobileContainerProps) => {
  const { open, close } = useOverlay();

  const router = useRouter();
  const toast = useToast();

  /* 공고 삭제 */
  const { mutate: deleteExperimentPostMutation } = useDeleteExperimentPostMutation();

  const handleDeletePost = async () => {
    const isConfirmed = await overlay.openAsync<boolean>(({ isOpen, close: closeModal, unmount }) => (
      <ConfirmModal
        isOpen={isOpen}
        onOpenChange={(isModalOpen) => {
          if (!isModalOpen) {
            closeModal(false);
            unmount();
          }
        }}
        confirmTitle="해당 공고를 삭제할까요?"
        cancelText="닫기"
        confirmText="삭제하기"
        confirmButtonColor={colors.field09}
        onConfirm={() => closeModal(true)}
        isMobile
        closeIcon={false}
      />
    ));

    if (!isConfirmed) return;

    deleteExperimentPostMutation(
      { postId },
      {
        onSuccess: () => {
          toast.open({ message: '공고를 삭제하였습니다.', duration: 1700 });
          revalidateExperimentPosts();
          router.push('/');
        },
        onError: () => {
          toast.error({
            message: '공고 삭제를 실패하였습니다. 잠시 후 다시 시도해주세요.',
            duration: 1500,
          });
        },
      },
    );
  };

  const handleEditPost = () => {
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
        />
      ));
    }
  };

  const handleOpenMenuBottomSheet = () => {
    open(
      () => (
        <PostMenuBottomSheet
          postId={postId}
          onConfirm={close}
          onEditClick={handleEditPost}
          onDeleteClick={handleDeletePost}
        />
      ),
      {
        headerMode: 'drag-handle',
      },
    );
  };

  useEffect(() => {
    return () => {
      stopRecording();
    };
  }, []);

  return (
    <>
      <div>
        <ExperimentPostMobileHeader
          onOpenMenuBottomSheet={handleOpenMenuBottomSheet}
          postDetailData={postDetailData}
        />
        <ExperimentPostMobileContentWrapper
          postDetailData={postDetailData}
          applyMethodData={applyMethodData}
        />
      </div>
    </>
  );
};

export default ExperimentPostMobileContainer;
