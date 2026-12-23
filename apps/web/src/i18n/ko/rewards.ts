// src/i18n/ko/rewards.ts — /rewards 한국어 사전 (영문판과 1:1).
import type { Rewards } from '../en/rewards'

export const rewards: Rewards = {
  title: '추천 보상',
  description: '초대 코드, 추천 보상, 그리고 친구의 마일스톤이 GURU 에너지에 쌓이는 과정을 확인하세요.',
  h2: '추천 보상 추적',
  accountLine: '보상은 계정 페이지에서 로그인한 계정을 따릅니다.',
  noAccountPre: '아직 계정이 없습니다 — 계정 페이지에서 만들거나 조회하세요.',
  noAccountLink: '계정 페이지로 이동',
  codeLabel: '내 초대 코드',
  earnedLabel: '획득한 추천 보상:',
  earnedUnit: 'GURU',
  noCode: '이 계정에는 아직 초대 코드가 없습니다.',
  copyBtn: '초대 링크 복사',
  msgClipboard: '클립보드를 사용할 수 없습니다 — 링크가 아래에 표시됩니다.',
  msgCopied: '초대 링크가 복사되었습니다.',
  msgNotFound: '계정을 찾을 수 없습니다. 번호를 확인하고 다시 시도하세요.',
  msgLookupFail: '조회에 실패했습니다.',
  msgNetwork: '네트워크 오류입니다. API에 접근할 수 있나요?',
  historyH2: '내 추천',
  historyNote: '내 초대 코드를 연결한 친구들 — 그리고 보상이 쌓인 마일스톤.',
  historyPending: '친구별 추적이 곧 제공됩니다 — 위의 총액은 실시간입니다.',
  historyEmpty: '아직 추천이 없습니다 — 초대 링크를 공유해 보세요.',
  mScan: '첫 검사',
  mMonthly: '월간 플랜',
  mGuardianPro: 'Guardian Pro 플랜',
  mRootzPro: 'Rootz Pro 플랜',
  mRootzLite: 'Rootz Lite 플랜',
  mPending: '지급 대기 중',
  boundLabel: '연결일',
  howH2: '작동 방식',
  howItems: [
    '초대 링크를 공유하세요 — 친구가 자신의 계정에 내 코드를 연결합니다. 계정당 평생 한 번만 연결할 수 있습니다.',
    '친구의 마일스톤이 완료되면(첫 검사, 플랜 업그레이드) 추천 보상이 두 계정 모두에 쌓입니다.',
    '보상은 GURU 에너지에 들어갑니다 — 상주 구루를 사용하는 바로 그 에너지입니다.',
  ],
}

export default rewards
