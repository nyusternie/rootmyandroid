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
  timeNoteA: 'Guardian Angel과 Rootz Pro는 선불 구독입니다: 원할 때 언제든 시간을 추가하세요 — 자동 갱신 없음, 카드 저장 없음. ',
  timeLinkPricing: '가격',
  timeNoteB: ' 페이지에서 현재 구성을 확인하세요. 이 페이지의 직접 결제는 곧 돌아옵니다.',
  redeemH2: '코드 사용',
  redeemNote: '바우처 코드가 있나요? 여기에 입력하면 위의 계정 번호에 요금제 시간이 충전됩니다.',
  redeemPlaceholder: 'XXXX-XXXX-XXXX-XXXX',
  redeemBtn: '사용',
  auditH2: '기기 감사',
  auditNote: '어떤 기기든 실시간으로 스캔하세요 — Android 기기에서 어떤 앱이 실제로 백업되는지, 어떤 앱이 휴대폰 한 대 잃는 것으로 사라지는지 확인하세요.',
  auditBtn: '기기 감사 열기',
  msgSaved: '이 번호를 저장하세요 — 계정에 접근하는 유일한 방법입니다.',
  msgCreateFail: '계정을 만들 수 없습니다. 다시 시도하세요.',
  msgNetwork: '네트워크 오류입니다. API에 접근할 수 있나요?',
  msgNotFound: '계정을 찾을 수 없습니다. 번호를 확인하고 다시 시도하세요.',
  msgInvalidNumber: '유효한 16자리 계정 번호로 보이지 않습니다.',
  msgLookupFail: '조회에 실패했습니다.',
  msgRedeemed: '코드가 사용되었습니다 — 요금제 시간이 계정에 추가되었습니다.',
  msgAlreadyRedeemed: '이 코드는 이미 사용되었습니다.',
  msgCodeInvalid: '유효하지 않은 코드입니다. 확인 후 다시 시도하세요.',
  msgInvalidCode: '유효한 코드로 보이지 않습니다.',
  msgRedeemFail: '코드 사용에 실패했습니다.',
  msgPaid: '결제가 접수되었습니다 — 잔액은 곧 업데이트됩니다.',
  msgCancelled: '결제가 취소되었습니다. 청구된 금액은 없습니다.',
}

export default account
