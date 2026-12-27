'use client';

import React, { useMemo, useState } from 'react';
import { FormProvider } from 'react-hook-form';

import Button from '@common/Button';
import { STEP, UPLOAD_STEP_LIST } from '@constants/steps';
import useLeaveConfirmModal from '@hooks/useLeaveConfirmModal';
import FunnelStepGuard from '@join/components/FunnelStepGuard';
import useFunnel from '@join/hooks/useFunnel';
import { UploadExperimentPostSchemaType } from '@schema/upload/uploadExperimentPostSchema';

import {
  buttonContainer,
  uploadContentLayout,
  uploadLayout,
  uploadContainerLayout,
} from './UploadContainer.css';
import { VALIDATION_FIELDS_BY_STEP } from '../../constants/validationFieldsByStep';
import useManageExperimentPostForm from '../../hooks/useManageExperimentPostForm';
import ApplyMethodSection from '../ApplyMethodSection';
import DescriptionSection from '../DescriptionSection';
import OutlineSection from '../OutlineSection';
import ProgressBarSection from '../ProgressBarSection';

const AUTO_INPUT_FIELDS: (keyof UploadExperimentPostSchemaType)[] = ['leadResearcher', 'place'];

const UploadContainer = () => {
  const [images, setImages] = useState<(File | string)[]>([]);

  const { form, handleSubmit, extractKeywordsFromContent, isExtracting } =
    useManageExperimentPostForm({ images });

  // 자동 입력 필드 제외 isDirty 체크
  const isUserInputDirty = useMemo(() => {
    return Object.keys(form.formState.dirtyFields).some(
      (key) => !AUTO_INPUT_FIELDS.includes(key as keyof UploadExperimentPostSchemaType),
    );
  }, [form.formState.dirtyFields]);

  useLeaveConfirmModal({ isUserInputDirty, goHome: false });

  const { Funnel, currentStepIdx, Step, step, FunnelProvider, goToNext, goToPrev, isSubmitStep } =
    useFunnel(UPLOAD_STEP_LIST);

  const handleNext = async () => {
    const isValid = await form.trigger(
      VALIDATION_FIELDS_BY_STEP[step as keyof typeof VALIDATION_FIELDS_BY_STEP],
    );

    if (isValid) {
      goToNext();
    }
  };

  const experimentDateChecked =
    form.getValues('startDate') === null && form.getValues('endDate') === null;

  return (
    <section className={uploadContainerLayout({ step })}>
      <FormProvider {...form}>
        <FunnelProvider>
          <FunnelStepGuard isDirty={form.formState.isDirty}>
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
                    <DescriptionSection
                      images={images}
                      setImages={setImages}
                      isLoading={isExtracting}
                    />
                    <OutlineSection
                      experimentDateChecked={experimentDateChecked}
                      extractKeywordsFromContent={extractKeywordsFromContent}
                      isPending={isExtracting}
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
                  variant="primary"
                  size="small"
                  width="20rem"
                  onClick={isSubmitStep ? handleSubmit : handleNext}
                >
                  {isSubmitStep ? '공고 등록하기' : '다음으로'}
                </Button>
              </div>
            </div>
          </FunnelStepGuard>
        </FunnelProvider>
      </FormProvider>
    </section>
  );
};

export default UploadContainer;
