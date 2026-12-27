'use client';

import { use } from 'react';

import useUserInfo from '@home/hooks/useUserInfo';
import { isParticipantInfo, isResearcherInfo } from '@utils/typeGuard';

import {
  isParticipantParams,
  isResearcherParams,
  PARTICIPANT_EDIT_COMPONENT_MAP,
  RESEARCHER_EDIT_COMPONENT_MAP,
} from './constants/componentMap';
import { ParticipantParams, ResearcherParams } from './types/params';


interface PageProps {
  params: Promise<{
    infoType: ParticipantParams | ResearcherParams;
  }>;
}

const EditProfilePage = ({ params }: PageProps) => {
  const { infoType } = use(params);
  const { userInfo } = useUserInfo();

  const isParticipant = isParticipantInfo(userInfo) && isParticipantParams(infoType);
  const isResearcher = isResearcherInfo(userInfo) && isResearcherParams(infoType);

  if (!userInfo) {
    return null;
  }

  if (isParticipant) {
    const ParticipantEditComponent = PARTICIPANT_EDIT_COMPONENT_MAP[infoType];

    return <ParticipantEditComponent userInfo={userInfo} />;
  }

  if (isResearcher) {
    const ResearcherEditComponent = RESEARCHER_EDIT_COMPONENT_MAP[infoType];

    return <ResearcherEditComponent userInfo={userInfo} />;
  }
};

export default EditProfilePage;
