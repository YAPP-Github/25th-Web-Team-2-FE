import { zodResolver } from '@hookform/resolvers/zod';
import * as Sentry from '@sentry/nextjs';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { overlay } from 'overlay-kit';
import { Dispatch, SetStateAction, useEffect, useMemo } from 'react';
import { FieldErrors, useForm } from 'react-hook-form';

import AlertModal from '@common/Modal/AlertModal';
import { MATCH_TYPE } from '@constants/filters';
import { PATH } from '@constants/path';
import { queryKey } from '@constants/queryKey';
import { STEP } from '@constants/steps';
import useEditExperimentPostMutation from '@edit/[postId]/hooks/useEditExperimentPostMutation';
import useOriginExperimentPostQuery from '@edit/[postId]/hooks/useOriginExperimentPostQuery';
import { useToast } from '@hooks/useToast';
import { stopRecording, trackEvent } from '@lib/mixpanelClient';
import revalidateExperimentPosts from '@post/[postId]/actions';
import useApplyMethodQuery from '@post/[postId]/hooks/useApplyMethodQuery';
import {
  UploadExperimentPostSchema,
  UploadExperimentPostSchemaType,
  UploadExperimentPostSubmitSchema,
} from '@schema/upload/uploadExperimentPostSchema';

import useExtractKeywordsMutation from './useExtractKeywords';
import useUploadExperimentPostMutation from './useUploadExperimentPostMutation';
import useUploadImagesMutation from './useUploadImagesMutation';
import { EXPERIMENT_POST_DEFAULT_VALUES } from '../constants/experimentPostDefaultValues';
import { VALIDATION_FIELDS_BY_STEP } from '../constants/validationFieldsByStep';
import { convertLabelToValue } from '../utils/regionLabelValue';
import { transformOriginFormData } from '../utils/transformOriginFormData';
import { uploadImages } from '../utils/uploadImages';

interface useUploadExperimentPostProps {
  images: (File | string)[];
  isEdit?: boolean;
  postId?: string;
  setImages?: Dispatch<SetStateAction<(File | string)[]>>;
}

const useManageExperimentPostForm = ({
  images,
  isEdit = false,
  postId,
  setImages,
}: useUploadExperimentPostProps) => {
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();

  const { mutateAsync: uploadImageMutation } = useUploadImagesMutation();
  const { mutateAsync: uploadExperimentPost } = useUploadExperimentPostMutation();
  const { mutateAsync: editExperimentPost } = useEditExperimentPostMutation();
  const { mutateAsync: extractKeywords, isPending: isExtracting } = useExtractKeywordsMutation();

  // 기존 공고 데이터 불러오기
  const {
    data: originExperimentData,
    isLoading: isExperimentLoading,
    error: originExperimentError,
  } = useOriginExperimentPostQuery({
    postId: postId,
  });

  // 참여 방법 불러오기
  const { data: applyMethodData, isLoading: isApplyMethodLoading } = useApplyMethodQuery({
    postId: postId,
  });

  // 기존 공고 데이터 Form 형식으로 포맷
  const originFormData = useMemo(() => {
    if (!originExperimentData || !applyMethodData) return undefined;
    return transformOriginFormData(originExperimentData, applyMethodData);
  }, [originExperimentData, applyMethodData]);

  // 공고 form
  const form = useForm<UploadExperimentPostSchemaType>({
    mode: 'onBlur',
    reValidateMode: 'onChange',
    resolver: zodResolver(UploadExperimentPostSchema()),
    defaultValues: EXPERIMENT_POST_DEFAULT_VALUES,
  });

  // 기존 공고 데이터로 form reset
  useEffect(() => {
    if (isEdit && originFormData) {
      setImages?.(originFormData.imageListInfo.images as (string | File)[]);
      form.reset(originFormData);
    }
  }, [isEdit, originFormData, form, setImages]);

  const handleSubmit = async (data: UploadExperimentPostSchemaType) => {
    /* 이미지 먼저 등록 */
    const updatedImages = await uploadImages(images, uploadImageMutation);

    const submitData = UploadExperimentPostSubmitSchema().parse(data);

    /* 최종 공고 FormData */
    const updatedData = {
      ...submitData,
      area: data.area ? convertLabelToValue(data.area) : null,
      imageListInfo: { images: updatedImages },
      place:
        data.matchType === MATCH_TYPE.ONLINE || !submitData.isOnCampus || data.place === ''
          ? null
          : data.place,
    };

    if (isEdit && postId) {
      await editExperimentPost(
        { postId, data: updatedData },
        {
          onSuccess: async () => {
            toast.open({ message: '공고가 수정되었어요!', duration: 1000 });
            await revalidateExperimentPosts(postId);

            // 다시 공고 수정 페이지로 이동했을 때 기존 데이터 남지 않도록 캐시 무효화
            await queryClient.invalidateQueries({
              queryKey: queryKey.originExperimentPost(postId),
              refetchType: 'active',
            });
            await queryClient.invalidateQueries({ queryKey: queryKey.applyMethod(postId) });
            await queryClient.invalidateQueries({ queryKey: queryKey.post.all });
            router.push(`/post/${postId}`);
            form.reset();
          },
          onError: (error) => {
            overlay.open(({ isOpen, unmount }) => (
              <AlertModal
                title="공고 수정에 실패했어요"
                description={error.message}
                open={isOpen}
                onOpenChange={(open) => {
                  if (!open) unmount();
                }}
                handleCloseModal={unmount}
              />
            ));
          },
        },
      );
    } else {
      uploadExperimentPost(updatedData, {
        onSuccess: async (response) => {
          toast.open({ message: '공고가 등록되었어요!', duration: 1000 });
          await revalidateExperimentPosts();
          router.push(`/post/${response.postInfo.experimentPostId}`);
          form.reset();
        },
        onError: (error) => {
          overlay.open(({ isOpen, unmount }) => (
            <AlertModal
              title="공고 등록에 실패했어요"
              description={error.message || '시간을 두고 다시 시도해 주세요'}
              open={isOpen}
              onOpenChange={(open) => {
                if (!open) unmount();
              }}
              handleCloseModal={unmount}
            />
          ));
        },
      });
      trackEvent('Post Upload', {
        action: 'Upload Click',
        path: PATH.upload,
      });
    }

    stopRecording();
  };

  const handleSubmitError = (errors: FieldErrors) => {
    Sentry.withScope((scope) => {
      scope.setLevel('info');
      scope.setTag('zod', 'formInvalidError');
      scope.setExtra('errors', errors);
      scope.setExtra('data', form.getValues());

      scope.setContext('validationErrors', {
        errors: JSON.parse(JSON.stringify(errors)),
        formData: JSON.parse(JSON.stringify(form.getValues())),
      });

      Sentry.captureException(new Error('공고 유효성 검증에 실패했어요.'));
    });
  };

  const extractKeywordsFromContent = async () => {
    try {
      const content = form.getValues('content');
      const response = await extractKeywords(content);
      const keywords = response.experimentPostKeywords;

      //  단일 필드
      if (keywords.reward) {
        form.setValue('reward', keywords.reward);
      }
      if (keywords.matchType) {
        form.setValue('matchType', keywords.matchType);

        if (keywords.matchType === MATCH_TYPE.ONLINE) {
          form.setValue('region', null);
          form.setValue('area', null);
          form.setValue('place', null);
          form.setValue('detailedAddress', null);
          form.setValue('isOnCampus', false);
        }
      }
      if (keywords.timeRequired) {
        form.setValue('timeRequired', keywords.timeRequired);
      }
      if (keywords.count) {
        form.setValue('count', keywords.count);
      }

      //  중첩된 필드: applyMethod
      if (keywords.applyMethod) {
        form.setValue('applyMethodInfo.content', keywords.applyMethod.content);
        if (keywords.applyMethod.isFormUrl && keywords.applyMethod.formUrl) {
          form.setValue('addLink', true);
          form.setValue('applyMethodInfo.formUrl', keywords.applyMethod.formUrl);
        }
        if (keywords.applyMethod.isPhoneNum && keywords.applyMethod.phoneNum) {
          form.setValue('addContact', true);
          form.setValue('applyMethodInfo.phoneNum', keywords.applyMethod.phoneNum);
        }
      }

      //  중첩된 필드: targetGroup
      if (keywords.targetGroup) {
        form.setValue('targetGroupInfo.startAge', keywords.targetGroup.startAge);
        form.setValue('targetGroupInfo.endAge', keywords.targetGroup.endAge);
        form.setValue('targetGroupInfo.genderType', keywords.targetGroup.genderType);
        if (keywords.targetGroup.otherCondition) {
          form.setValue('targetGroupInfo.otherCondition', keywords.targetGroup.otherCondition);
        }
      }

      // NOTE: AI 입력 후 다른 인풋 입력을 사용자가 놓치지 않도록 유효성 검증을 수행해요.
      // AI 키워드 추출 버튼이 다른 스텝으로 이동하면 수정 필요해요.
      form.trigger([
        ...VALIDATION_FIELDS_BY_STEP[STEP.outline],
        ...VALIDATION_FIELDS_BY_STEP[STEP.applyMethod],
      ]);
    } catch (error) {
      toast.error({ message: '키워드 추출에 실패했어요.' });
      Sentry.withScope((scope) => {
        scope.setLevel('error');
        scope.setTag('ai', 'keywordExtractionError');
        scope.setContext('keywordExtractionError', {
          error,
        });

        Sentry.captureException(new Error('키워드 추출에 실패했어요.'));
      });
    }
  };

  return {
    form,
    handleSubmit: form.handleSubmit(handleSubmit, handleSubmitError),
    isLoading: isExperimentLoading || isApplyMethodLoading,
    applyMethodData,
    isAuthor: originExperimentData?.isAuthor ?? false,
    isRecruitStatus: originExperimentData?.recruitStatus ?? true,
    originExperimentError,

    originFormData,
    extractKeywordsFromContent,
    isExtracting,
  };
};

export default useManageExperimentPostForm;
