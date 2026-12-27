'use client';

import { ReactNode } from 'react';
import { useFormContext } from 'react-hook-form';


import useLeaveConfirmModal from '@hooks/useLeaveConfirmModal';
import TitleSection from '@join/mobile/components/TitleSection';
import { colors } from '@styles/colors';

import { mainContentLayout } from './EditFormLayout.css';

interface EditFormLayoutProps {
  title: string;
  children: ReactNode;
  description?: string;
  emailBadge?: ReactNode;
}

const EditFormLayout = ({ title, description, children, emailBadge }: EditFormLayoutProps) => {
  const form = useFormContext();
  useLeaveConfirmModal({
    isUserInputDirty: form.formState.isDirty,
    goHome: false,
    isMobile: true,
    confirmButtonColor: colors.primaryMint,
  });

  return (
    <main className={mainContentLayout}>
      <TitleSection title={title} description={description} emailBadge={emailBadge} />
      <>{children}</>

    </main>
  );
};

export default EditFormLayout;
