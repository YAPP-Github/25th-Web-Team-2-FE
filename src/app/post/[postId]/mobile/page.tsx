import { fetchExperimentPost } from '../server/fetchExperimentPost';
import ExperimentPostMobileContainer from './components/ExperimentPostMobileContainer';

interface MobilePageProps {
  params: Promise<{ postId: string }>;
}

export default async function ExperimentDetailPostMobilePage({ params }: MobilePageProps) {
  const { postId } = await params;

  const { postDetailData, applyMethodData } = await fetchExperimentPost(postId);

  return (
    <ExperimentPostMobileContainer
      postId={postId}
      postDetailData={postDetailData}
      applyMethodData={applyMethodData}
    />
  );
}
