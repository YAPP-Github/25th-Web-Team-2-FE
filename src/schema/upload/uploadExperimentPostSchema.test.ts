import { describe, expect, it } from 'vitest';

import { UploadExperimentPostSchema } from './uploadExperimentPostSchema';

// 공고 등록 폼에서 신청 링크 입력란에 표시되는 검증 메시지
const getFormUrlMessages = (formUrl: string) => {
  const result = UploadExperimentPostSchema().safeParse({
    applyMethodInfo: {
      content: '아래 링크로 신청해 주세요',
      formUrl,
      phoneNum: null,
    },
  });

  return (result.error?.issues ?? [])
    .filter(({ path }) => path.join('.') === 'applyMethodInfo.formUrl')
    .map(({ message }) => message);
};

describe('공고 등록 시 신청 링크 검증', () => {
  it('연구자가 https 주소를 입력하면 신청 링크로 등록할 수 있다.', () => {
    expect(getFormUrlMessages('https://forms.gle/gradmeet')).toEqual([]);
  });

  it('연구자가 웹 주소가 아닌 값을 입력하면 안내 메시지가 보이고 등록할 수 없다.', () => {
    expect(getFormUrlMessages('javascript:alert(document.cookie)')).toEqual([
      'http:// 또는 https:// 로 시작하는 주소를 입력해 주세요',
    ]);
  });
});
