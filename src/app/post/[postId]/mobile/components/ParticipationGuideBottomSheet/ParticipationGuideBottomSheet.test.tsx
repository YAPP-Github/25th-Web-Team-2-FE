import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { customRender } from '@/tests/test-utils';
import { UploadExperimentPostSchema } from '@schema/upload/uploadExperimentPostSchema';

import ParticipationGuideBottomSheet from './index';

const renderBottomSheet = (formUrl: string) =>
  customRender(
    <ParticipationGuideBottomSheet
      onConfirm={vi.fn()}
      applyMethodData={{
        applyMethodId: 1,
        content: '아래 링크로 신청해 주세요',
        phoneNum: null,
        formUrl,
      }}
    />,
  );

describe('공고의 신청 링크', () => {
  it('참여자가 참여 방법을 열면 신청 링크를 눌러 이동할 수 있다.', () => {
    // given
    const formUrl = 'https://forms.gle/gradmeet';

    // when
    renderBottomSheet(formUrl);

    // then
    expect(screen.getByRole('link', { name: formUrl })).toHaveAttribute('href', formUrl);
  });

  it('신청 링크가 웹 주소가 아닌 공고는 참여자에게 링크 없이 글자로만 보인다.', () => {
    // given
    const formUrl = 'javascript:alert(document.cookie)';

    // when
    renderBottomSheet(formUrl);

    // then
    expect(screen.getByText(formUrl)).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('연구자가 신청 링크에 웹 주소가 아닌 값을 입력하면 공고를 등록할 수 없다.', () => {
    // given
    const applyMethodInfo = {
      content: '아래 링크로 신청해 주세요',
      formUrl: 'javascript:alert(document.cookie)',
      phoneNum: null,
    };

    // when
    const result = UploadExperimentPostSchema().safeParse({ applyMethodInfo });

    // then
    const formUrlMessages = result.error?.issues
      .filter(({ path }) => path.join('.') === 'applyMethodInfo.formUrl')
      .map(({ message }) => message);

    expect(formUrlMessages).toEqual(['http:// 또는 https:// 로 시작하는 주소를 입력해 주세요']);
  });
});
