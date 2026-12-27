import { useRouter } from 'next/navigation';
import { overlay } from 'overlay-kit';
import { useEffect } from 'react';

import ConfirmModal from '@common/Modal/ConfirmModal';
import { colors } from '@styles/colors';

interface UseLeaveConfirmModalOptions {
  isUserInputDirty: boolean;
  // 나가기를 선택했을 때 홈으로 이동할지, 이전 페이지로 돌아갈지
  goHome: boolean;
  isMobile?: boolean;
  confirmButtonColor?: string;
}

/**
 * 입력 중인 내용이 있을 때 브라우저 뒤로 가기를 누르면 이탈 확인 모달을 띄운다.
 */
const useLeaveConfirmModal = ({
  isUserInputDirty,
  goHome,
  isMobile = false,
  confirmButtonColor = colors.field09,
}: UseLeaveConfirmModalOptions) => {
  const router = useRouter();

  useEffect(() => {
    if (!isUserInputDirty || typeof window === 'undefined') {
      return;
    }

    history.pushState(null, '', location.href);

    let isModalOpen = false;
    let isLeaving = false;

    const handlePopState = async (event: PopStateEvent) => {
      event.preventDefault();
      history.pushState(null, '', location.href);

      if (isModalOpen || isLeaving) return;

      isModalOpen = true;
      const isConfirmed = await overlay.openAsync<boolean>(({ isOpen, close, unmount }) => (
        <ConfirmModal
          isMobile={isMobile}
          isOpen={isOpen}
          onOpenChange={(open) => {
            if (!open) {
              close(false);
              unmount();
            }
          }}
          confirmTitle="페이지에서 나가시겠어요?"
          descriptionText="입력한 내용은 따로 저장되지 않아요"
          cancelText="취소"
          confirmText="나가기"
          confirmButtonColor={confirmButtonColor}
          onConfirm={() => close(true)}
        />
      ));
      isModalOpen = false;

      if (!isConfirmed) return;

      isLeaving = true;

      if (goHome) {
        router.push('/');
      } else {
        history.go(-2);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [isUserInputDirty, goHome, isMobile, confirmButtonColor, router]);
};

export default useLeaveConfirmModal;
