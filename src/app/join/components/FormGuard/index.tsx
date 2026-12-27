'use client';

import { PropsWithChildren } from 'react';
import { useFormContext } from 'react-hook-form';

import useLeaveConfirmModal from '@hooks/useLeaveConfirmModal';

const FormGuard = ({ children }: PropsWithChildren) => {
  const { formState } = useFormContext();

  useLeaveConfirmModal({ isUserInputDirty: formState.isDirty, goHome: true });

  return <>{children}</>;
};

export default FormGuard;
