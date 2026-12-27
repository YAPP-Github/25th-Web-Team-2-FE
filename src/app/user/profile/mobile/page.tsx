import MobileProfileHeader from './components/MobileProfileHeader';
import MobileProfileSection from './components/MobileProfileSection';
import MobileUserInfoSection from './components/MobileUserInfoSection';

interface MobileProfilePageProps {
  searchParams: Promise<{
    tab?: string;
  }>;
}

const MobileProfilePage = async ({ searchParams }: MobileProfilePageProps) => {
  const { tab } = await searchParams;

  return (
    <>
      <MobileProfileHeader />
      <MobileUserInfoSection />
      <MobileProfileSection defaultTab={tab} />
    </>
  );
};

export default MobileProfilePage;
