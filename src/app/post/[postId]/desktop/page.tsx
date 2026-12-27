import { fetchExperimentPost } from '../server/fetchExperimentPost';
import ExperimentPostContainer from './components/ExperimentPostContainer';

interface DesktopPageProps {
  params: Promise<{ postId: string }>;
}

export default async function ExperimentPostDesktopPage({ params }: DesktopPageProps) {
  const { postId } = await params;

  const { postDetailData, applyMethodData } = await fetchExperimentPost(postId);

  return (
    <ExperimentPostContainer postDetailData={postDetailData} applyMethodData={applyMethodData} />
  );
}
