import { describe, expect, it } from 'vitest';

import { UploadExperimentPostSchema } from './uploadExperimentPostSchema';

const FORM_URL_PATH = 'applyMethodInfo.formUrl';

describe('공고 등록 시 신청 링크 검증', () => {
  it('연구자가 https 주소를 입력하면 신청 링크 입력란에 오류가 표시되지 않는다.', () => {
    // given
    const applyMethodInfo = {
      content: '아래 링크로 신청해 주세요',
      formUrl: 'https://forms.gle/gradmeet',
      phoneNum: null,
    };

    // when
    const result = UploadExperimentPostSchema().safeParse({ applyMethodInfo });

    // then
    const formUrlIssues = result.error?.issues.filter(
      ({ path }) => path.join('.') === FORM_URL_PATH,
    );
    expect(formUrlIssues).toEqual([]);
  });

  it('연구자가 웹 주소가 아닌 값을 입력하면 안내 메시지가 보이고 등록할 수 없다.', () => {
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
      .filter(({ path }) => path.join('.') === FORM_URL_PATH)
      .map(({ message }) => message);
    expect(formUrlMessages).toEqual(['http:// 또는 https:// 로 시작하는 주소를 입력해 주세요']);
  });
});
