import EditExperimentPost from './components/EditExperimentPost';

const EditPostPage = async ({ params }: { params: Promise<{ postId: string }> }) => {
  return <EditExperimentPost params={await params} />;
};

export default EditPostPage;
