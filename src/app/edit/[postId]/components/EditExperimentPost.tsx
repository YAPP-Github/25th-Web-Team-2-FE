'use client';

import { usePathname, useRouter } from 'next/navigation';
import { overlay } from 'overlay-kit';
import { useEffect, useState } from 'react';
import { FormProvider } from 'react-hook-form';

import Button from '@common/Button';
import AlertModal from '@common/Modal/AlertModal';
import Spinner from '@common/Spinner';
import { STEP, UPLOAD_STEP_LIST } from '@constants/steps';
import useLeaveConfirmModal from '@hooks/useLeaveConfirmModal';
import useFunnel from '@join/hooks/useFunnel';
import { emptySubTitle } from '@my-posts/components/MyPostsTable/MyPostsTable.css';
import { emptyViewLayout } from '@post/[postId]/desktop/components/ExperimentPostContainer/ExperimentPostContainer.css';
import ApplyMethodSection from '@upload/components/ApplyMethodSection';
import DescriptionSection from '@upload/components/DescriptionSection';
import OutlineSection from '@upload/components/OutlineSection';
import ProgressBarSection from '@upload/components/ProgressBarSection';
import {
  uploadLayout,
  buttonContainer,
  uploadContentLayout,
  uploadContainerLayout,
} from '@upload/components/UploadContainer/UploadContainer.css';
import { VALIDATION_FIELDS_BY_STEP } from '@upload/constants/validationFieldsByStep';
import useManageExperimentPostForm from '@upload/hooks/useManageExperimentPostForm';

const EditExperimentPost = ({ params }: { params: { postId: string } }) => {
  const pathname = usePathname();
  const isEdit = pathname.startsWith('/edit');
  const router = useRouter();

  const [images, setImages] = useState<(File | string)[]>([]);

  const { Funnel, currentStepIdx, Step, step, FunnelProvider, goToNext, goToPrev, isSubmitStep } =
    useFunnel(UPLOAD_STEP_LIST);

  const { form, handleSubmit, isLoading, applyMethodData, isRecruitStatus, originExperimentError } =
    useManageExperimentPostForm({
      isEdit,
      postId: params.postId,
      images,
      setImages,
    });

  const isUserInputDirty = form.formState.isDirty;

  useLeaveConfirmModal({ isUserInputDirty, goHome: false });

  const handleNext = async () => {
    const isValid = await form.trigger(
      VALIDATION_FIELDS_BY_STEP[step as keyof typeof VALIDATION_FIELDS_BY_STEP],
    );

    if (isValid) {
      goToNext();
    }
  };

  // 공고를 불러오지 못하면 알림 모달을 띄우고, 닫으면 이전 페이지로 이동
  const hasLoadError = Boolean(originExperimentError);
  const loadErrorMessage = originExperimentError?.message ?? '';

  useEffect(() => {
    if (!hasLoadError) return;

    const overlayId = overlay.open(({ isOpen, unmount }) => (
      <AlertModal
        open={isOpen}
        onOpenChange={(open) => {
          if (!open) unmount();
        }}
        handleCloseModal={() => {
          unmount();
          router.back();
        }}
        title="공고를 불러오지 못했어요"
        description={loadErrorMessage}
      />
    ));

    return () => overlay.unmount(overlayId);
  }, [hasLoadError, loadErrorMessage, router]);

  useEffect(() => {
    if (applyMethodData) {
      form.reset({
        ...form.getValues(),
        addLink: !!applyMethodData.formUrl,
        addContact: !!applyMethodData.phoneNum,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applyMethodData]);

  const experimentDateChecked =
    form.getValues('startDate') === null && form.getValues('endDate') === null;
  const durationChecked = form.getValues('timeRequired') === null;

  if (isLoading) {
    return (
      <div className={emptyViewLayout}>
        <Spinner />
        <p className={emptySubTitle}>로딩중</p>
      </div>
    );
  }
  return (
    <section className={uploadContainerLayout({ step })}>
      <FormProvider {...form}>
        <FunnelProvider>
          <ProgressBarSection />
          <div className={uploadLayout}>
            <Funnel>
              {/* 실험 설명 */}
              <Step name={STEP.description}>
                <div className={uploadContentLayout}>
                  <DescriptionSection images={images} setImages={setImages} />
                </div>
              </Step>
              {/* 실험 개요 */}
              <Step name={STEP.outline}>
                <div style={{ display: 'flex', gap: '1.6rem' }}>
                  <DescriptionSection images={images} setImages={setImages} />
                  <OutlineSection
                    experimentDateChecked={experimentDateChecked}
                    durationChecked={durationChecked}
                    isRecruitStatus={isRecruitStatus}
                  />
                </div>
              </Step>
              {/* 실험 참여 방법 */}
              <Step name={STEP.applyMethod}>
                <div style={{ display: 'flex', gap: '1.6rem' }}>
                  <DescriptionSection images={images} setImages={setImages} />
                  <ApplyMethodSection />
                </div>
              </Step>
            </Funnel>
            {/* 버튼 */}
            <div className={buttonContainer}>
              {currentStepIdx > 0 && (
                <Button variant="neutral" size="small" width="8.4rem" onClick={goToPrev}>
                  이전으로
                </Button>
              )}
              <Button
                variant={isSubmitStep ? 'dark' : 'primary'}
                size="small"
                width="20rem"
                onClick={isSubmitStep ? handleSubmit : handleNext}
              >
                {isSubmitStep
                  ? form.formState.isSubmitting
                    ? '수정 중'
                    : '수정 완료'
                  : '다음으로'}
              </Button>
            </div>
          </div>
        </FunnelProvider>
      </FormProvider>
    </section>
  );
};

export default EditExperimentPost;
