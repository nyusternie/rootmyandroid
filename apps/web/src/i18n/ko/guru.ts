// src/i18n/ko/guru.ts — ko dictionary for the /guru tokens page.
// Typed against the English contract (typeof en). Glossary: GURU, Sage,
// The Elder never translated; prices stay Western Arabic numerals.
import type en from '../en/guru'

const guru: typeof en = {
  metaTitle: 'GURU 토큰',
  metaDescription:
    'GURU 에너지를 충전하세요 — 개방형 충전: 원하는 금액, 최소 1.00 GURU($1.00), 자동 갱신 없음, 자동 입금.',
  h1: 'GURU 토큰',
  heroImgAlt: '빨간 망토를 두른 Root My Android 로봇 마스코트가 노란 번개를 높이 들고 있습니다 — GURU 에너지.',
  lead:
    'GURU는 Root My Android AI 에이전트를 작동시키는 사용량 기반 에너지입니다. 에이전트 요청이 실행되기 전에 예상 청구 금액이 견적으로 제시되며, 직접 승인한 후 이 에너지에서 항목별 영수증과 함께 정산됩니다.',
  pegNote:
    '환율은 고정: 1.00 GURU = $1.00. GURU는 개방형 충전입니다 — 원하는 금액, 최소 1.00 GURU($1.00). 등급 없음, 할인 없음, 자동 갱신 없음. 추론은 요청당 한 번 청구됩니다.',
  scopeNote: 'GURU는 AI 에이전트 요청에만 사용됩니다. 요금제 시간을 구매할 수 없으며 요금제 일수로 전환되지도 않습니다.',
  nonRefundableNote: 'GURU 에너지 충전은 환불되지 않습니다. 견적은 예상 금액입니다 — 영수증에 실제 청구 금액이 표시됩니다.',
  topUpH2: '금액 선택',
  amountLabel: '충전 금액(USD)',
  amountHint: '원하는 금액, 최소 $1.00 — $1.00마다 1.00 GURU를 받습니다. USD와 GURU는 1:1입니다.',
  amountPlaceholder: '1.00',
  payH2: '암호화폐로 결제',
  payNote:
    'GURU는 본인 지갑에서 보내는 암호화폐로만 구매할 수 있습니다 — 입금 주소와 QR 코드가 바로 이 페이지에 표시되며, 네트워크가 확인하기 전까지는 아무것도 청구되지 않습니다. (2026-12-19 오너 재정: 암호화폐가 GURU를 구매하는 유일한 방법입니다.)',
  coinLabel: '코인',
  coinChips: [
    { ticker: 'btc', label: 'Bitcoin (BTC)' },
    { ticker: 'xmr', label: 'Monero (XMR)' },
    { ticker: 'zec', label: 'Zcash (ZEC)' },
    { ticker: 'bch', label: 'Bitcoin Cash (BCH)' },
    { ticker: 'ltc', label: 'Litecoin (LTC)' },
  ],
  coinHint: '보내실 코인의 티커, 예: ltc.',
  onRampCashApp: 'Cash App',
  onRampRobinhood: 'Robinhood',
  onRampH2: '암호화폐가 처음이신가요?',
  onRampBody: '이러한 미국 앱으로 카드나 계좌이체로 암호화폐를 구매할 수 있습니다 — 그 후 이 페이지에 표시된 입금 주소로 보내세요.',
  onRampFine: '당사는 이들과 제휴하지 않습니다; 신뢰하는 거래소라면 어디든 됩니다.',
  refundKicker: '환불 정책',
  refundLink: '환불 정책',
  refundNote: '암호화폐 결제는 설계상 최종입니다 — 몇 안 되는 예외와 PayPal 14일 환불 보증은 ',
  buyBtn: '계속',
  buyBtnBusy: '처리 중…',
  signInLead: 'GURU 에너지는 계정 번호에 연동됩니다.',
  signInCta: '먼저 계정 페이지에서 로그인한 뒤 돌아와 충전하세요.',
  signInLink: '내 계정 열기',
  errNoAccount: '이 기기에서 계정 번호를 찾을 수 없습니다. 먼저 계정 페이지에서 로그인하세요.',
  errAmount: '최소 $1.00 이상의 충전 금액을 입력하세요(예: 2.50).',
  errCoin: '보내실 코인을 입력하세요, 예: ltc.',
  errPayment: '입금 요청을 생성할 수 없습니다. 코인 티커를 확인하고 잠시 후 다시 시도하세요.',
  errNetwork: '네트워크 오류입니다. API에 접근할 수 있나요?',
  back: 'AI 에이전트로 돌아가기',
}

export default guru
