// src/i18n/ko/account.ts — 한국어 계정 페이지 사전. 계약은
// en/account.ts. 계정 번호 형식, 교환 코드 형식 및 제품명(Root My
// Android, Guardian Angel, Rootz, Rootz Pro)은 번역하지 않는다.
import type en from '../en/account'

const account: typeof en = {
  metaTitle: '계정',
  metaDescription: '당신의 Root My Android 계정: 계정 번호를 만들고 시간을 추가하세요. 이메일 없음, 비밀번호 없음.',
  h1: '당신의 계정',
  leadPre: '이메일 없음. 비밀번호 없음. 당신의 16자리 계정 번호가',
  leadIs: '곧',
  leadPost: ' 당신의 계정입니다 — 안전하게 보관하세요.',
  numH2: '계정 번호',
  numPlaceholder: '1234 5678 9012 3456',
  lookupBtn: '조회',
  createBtn: '새 계정 생성',
  balanceLabel: '잔액',
  daysUnit: '일',
  devicesH2: '당신의 기기',
  devicesNote:
    '이 계정과 페어링된 휴대폰들. 두 페이지 모두 동일한 16자리 번호를 요구합니다 — 계정 번호가 곧 자격 증명이며, 다른 정보는 저장되지 않습니다.',
  devicesGuardian: 'Guardian Angel 기기',
  devicesRootz: 'Rootz Terminal',
  devLinkGuardian: 'Guardian Angel',
  devFupMid: ' 관리 중인 휴대폰과 페어링 시간을 표시하며, 기기 측 설정은 앱에 그대로 남아 있습니다. ',
  devLinkTerminal: 'Terminal',
  devFupEnd: '은(는) 페어링된 Rootz 기기에서 종단간 암호화 셸을 엽니다.',
  timeH2: '시간 추가',
  timeNoteA: '모든 요금제는 기한이 있는 업그레이드입니다: 원할 때 언제든 시간을 추가하세요 — 자동 갱신 없음, 카드 저장 없음. ',
  timeLinkPricing: '가격',
  timeNoteB: ' 페이지에서 현재 구성을 확인하세요. 바로 아래에서 결제하세요 — 카드 결제는 PayPal을 통해 처리됩니다.',
  planLabel: '요금제 선택',
  plans: [
    { id: 'monthly', name: 'Guardian Angel Lite', sub: '$5.00 · 30일' },
    { id: 'guardian_pro', name: 'Guardian Angel Pro', sub: '$30.00 · 365일' },
    { id: 'rootz_lite', name: 'Rootz Lite', sub: '$2.50 · 30일' },
    { id: 'rootz_pro', name: 'Rootz Pro', sub: '$15.00 · 365일' },
  ],
  checkoutNote:
    '주문 생성 시 정확한 요금제 금액과 기간은 서버에서 설정됩니다 — 카드 정보는 절대 당사 서버를 거치지 않습니다.',
  errNoAccountCheckout: '먼저 위에 계정 번호를 입력한 후 요금제를 선택하세요.',
  errCheckoutStart: '결제를 시작할 수 없습니다. 잠시 후 다시 시도하세요.',
  errCapture: '결제가 승인되었지만 확정에 실패했습니다 — 결제대행사가 자동으로 입금 처리합니다; 재시도할 필요 없습니다.',
  errSdkLoad: '카드 결제를 불러올 수 없습니다. 잠시 후 다시 시도하세요.',
  errCancelledCheckout: '결제가 취소되었습니다. 청구된 금액이 없습니다.',
  payUnavailable: '현재 이 계정에서는 카드 결제를 사용할 수 없습니다.',
  msgCaptured: '결제 확인됨 — 요금제 시간이 계정에 추가되었습니다.',
  auditH2: '기기 감사',
  auditNote: '어떤 기기든 실시간으로 스캔하세요 — Android 기기에서 어떤 앱이 실제로 백업되는지, 어떤 앱이 휴대폰 한 대 잃는 것으로 사라지는지 확인하세요.',
  auditBtn: '기기 감사 열기',
  inviteH2: '친구 초대',
  inviteNote:
    '초대 링크를 공유하세요 — 친구가 초대 코드를 연결하면 친구의 마일스톤(첫 스캔, 요금제 업그레이드)마다 양쪽 모두에게 추천 보상이 지급됩니다.',
  inviteCodeLabel: '내 초대 코드',
  inviteEarnedLabel: '획득한 추천 보상:',
  inviteEarnedUnit: 'GURU',
  inviteCopyBtn: '초대 링크 복사',
  msgInviteCopied: '초대 링크가 복사되었습니다.',
  msgSaved: '이 번호를 저장하세요 — 계정에 접근하는 유일한 방법입니다.',
  msgCreateFail: '계정을 만들 수 없습니다. 다시 시도하세요.',
  msgNetwork: '네트워크 오류입니다. API에 접근할 수 있나요?',
  msgNotFound: '계정을 찾을 수 없습니다. 번호를 확인하고 다시 시도하세요.',
  msgInvalidNumber: '유효한 16자리 계정 번호로 보이지 않습니다.',
  msgLookupFail: '조회에 실패했습니다.',
  msgPaid: '결제가 접수되었습니다 — 잔액은 곧 업데이트됩니다.',
  msgCancelled: '결제가 취소되었습니다. 청구된 금액은 없습니다.',
}

export default account
