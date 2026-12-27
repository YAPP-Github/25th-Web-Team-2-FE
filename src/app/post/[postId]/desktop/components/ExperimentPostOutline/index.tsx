'use client';


import { overlay } from 'overlay-kit';

import { GENDER } from '@constants/user';
import { trackEvent } from '@lib/mixpanelClient';
import { formatExperimentCount } from '@utils/formatExperimentCount';

import {
  checkButton,
  postOutlineContent,
  postOutlineLayout,
  postOutlineTitle,
  participationCount,
  otherConditionWrapper,
  buttonContainer,
  scrollableContent,
  dynamicSpacing,
  divider,
} from './ExperimentPostOutline.css';
import { UseApplyMethodQueryResponse } from '../../../hooks/useApplyMethodQuery';
import { UseQueryExperimentDetailsAPIResponse } from '../../../hooks/useExperimentDetailsQuery';
import { formatDate } from '../../../utils/formatDate';
import { getAddressDisplay } from '../../../utils/getAddressDisplay';
import { getDurationLabel } from '../../../utils/getDurationLabel';
import { getGenderLabel } from '../../../utils/getGenderLabel';
import { getMatchTypeText } from '../../../utils/getMatchTypeText';
import ParticipationGuideModal from '../ParticipationGuideModal';

interface ExperimentPostOutlineProps {
  postDetailData: UseQueryExperimentDetailsAPIResponse;
  applyMethodData: UseApplyMethodQueryResponse | undefined;
}

const ExperimentPostOutline = ({ postDetailData, applyMethodData }: ExperimentPostOutlineProps) => {
  const { address, recruitStatus, summary, targetGroup } = postDetailData;

  if (!applyMethodData) return null;

  return (
    <div className={postOutlineLayout}>
      <h3 className={postOutlineTitle}>실험 개요</h3>
      <div className={scrollableContent}>
        <table className={postOutlineContent}>
          <tbody>
            <tr>
              <th>모집 대상</th>
              <td>
                <p>
                  만 {targetGroup.startAge} ~ {targetGroup.endAge}세,{' '}
                  {targetGroup.genderType === GENDER.ALL
                    ? '성별 무관'
                    : getGenderLabel(targetGroup.genderType)}
                </p>
              </td>
            </tr>
          </tbody>
        </table>

        {targetGroup.otherCondition ? (
          <div className={otherConditionWrapper}>{targetGroup.otherCondition}</div>
        ) : (
          <div className={dynamicSpacing} />
        )}

        <table className={postOutlineContent}>
          <tbody>
            <tr>
              <th>참여 보상</th>
              <td>{summary.reward}</td>
            </tr>
          </tbody>
        </table>

        <div className={divider} />

        <table className={postOutlineContent}>
          <tbody>
            <tr>
              <th>실험 일시</th>
              <td>
                {summary.startDate && summary.endDate
                  ? summary.startDate === summary.endDate
                    ? summary.startDate
                    : `${formatDate(summary.startDate)} ~ ${formatDate(summary.endDate)}`
                  : '본문 참고'}
              </td>
            </tr>
            <tr>
              <th>진행 방식</th>
              <td>{getMatchTypeText(summary.matchType)}</td>
            </tr>
            <tr>
              <th>소요 시간</th>
              <td>
                <span className={participationCount}>
                  {formatExperimentCount(summary.count)} 참여
                </span>
                {summary.timeRequired
                  ? `회당 ${getDurationLabel(summary.timeRequired)}`
                  : '본문 참고'}
              </td>
            </tr>
            <tr>
              <th>실험 장소</th>
              <td>
                <p>{getAddressDisplay(summary.matchType, address)}</p>
              </td>
            </tr>

            <tr>
              <th>연구 책임</th>
              <td>
                <p>{summary.leadResearcher}</p>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className={buttonContainer}>
        {recruitStatus ? (
          <button
            className={checkButton()}
            onClick={() => {
              trackEvent('ApplyMethod Interaction', {
                action: 'Click ApplyMethod Modal',
                device: 'desktop',
              });
              overlay.open(({ isOpen, unmount }) => (
                <ParticipationGuideModal
                  isOpen={isOpen}
                  onOpenChange={(open) => {
                    if (!open) unmount();
                  }}
                  applyMethodData={applyMethodData}
                />
              ));
            }}
          >
            참여하기
          </button>
        ) : (
          <button className={checkButton({ disabled: true })} disabled>
            모집이 완료되었어요
          </button>
        )}
      </div>
    </div>
  );
};

export default ExperimentPostOutline;
