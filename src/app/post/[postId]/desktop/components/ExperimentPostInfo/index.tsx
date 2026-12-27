'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { overlay } from 'overlay-kit';
import { useEffect } from 'react';

import Icon from '@components/Icon';
import { useToast } from '@hooks/useToast';
import { stopRecording } from '@lib/mixpanelClient';
import useDeleteExperimentPostMutation from '@my-posts/hooks/useDeleteExperimentPostMutation';
import { colors } from '@styles/colors';

import {
  buttonStyles,
  postHeaderContainer,
  postInfoLayout,
  postSubInfo,
  postTitle,
  viewsContainer,
} from './ExperimentPostInfo.css';
import revalidateExperimentPosts from '../../../actions';
import { UseQueryExperimentDetailsAPIResponse } from '../../../hooks/useExperimentDetailsQuery';
import { formatDate } from '../../../utils/formatDate';
import DeleteConfirmModal from '../DeleteConfirmModal';

interface ExperimentPostInfoProps {
  postDetailData: UseQueryExperimentDetailsAPIResponse;
}

const ExperimentPostInfo = ({ postDetailData }: ExperimentPostInfoProps) => {
  const toast = useToast();

  const router = useRouter();

  /* 공고 삭제 */
  const { mutate: deleteExperimentPostMutation } = useDeleteExperimentPostMutation();

  const handleDeletePost = async () => {
    const isConfirmed = await overlay.openAsync<boolean>(({ isOpen, close, unmount }) => (
      <DeleteConfirmModal
        isOpen={isOpen}
        onOpenChange={(open) => {
          if (!open) {
            close(false);
            unmount();
          }
        }}
        onDelete={() => close(true)}
      />
    ));

    if (!isConfirmed) return;

    deleteExperimentPostMutation(
      { postId: postDetailData.experimentPostId },
      {
        onSuccess: () => {
          toast.open({ message: '공고를 삭제하였습니다.', duration: 1700 });
          revalidateExperimentPosts();
          router.push('/');
        },
        onError: () => {
          toast.error({
            message: '공고 삭제를 실패하였습니다. 잠시 후 다시 시도해주세요.',
          });
        },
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
      <div className={postInfoLayout}>
        <div className={postHeaderContainer}>
          <h1 className={postTitle}>{postDetailData.title}</h1>
          {postDetailData.isAuthor && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
              <Link href={`/edit/${postDetailData.experimentPostId}`}>
                <button className={buttonStyles}>수정</button>
              </Link>
              <div style={{ width: '0.1rem', height: '0.8rem', backgroundColor: colors.line03 }} />
              <button className={buttonStyles} onClick={handleDeletePost}>
                삭제
              </button>
            </div>
          )}
        </div>
        <div className={postSubInfo}>
          <div>
            <time dateTime={postDetailData.uploadDate}>
              {formatDate(postDetailData.uploadDate)}
            </time>
          </div>
          <div>{postDetailData.isUploaderActive ? postDetailData.uploaderName : '탈퇴한 회원'}</div>
          <div className={viewsContainer}>
            <Icon icon="EyeTwo" width={16} height={16} color={colors.field06} />
            {postDetailData.views}
          </div>
        </div>
      </div>

    </>
  );
};

export default ExperimentPostInfo;
