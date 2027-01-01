// src/i18n/ko/pricing.ts — 한국어 가격 페이지 사전. 계약과 용어집은
// en/pricing.ts 참조: 제품 및 요금제 이름(Guardian Angel LITE / PRO,
// Rootz LITE / PRO)과 가격($5.00/$15.00/$30.00/$2.00, USD)은 번역하지 않음.
// 2026-12-19 r.41 카탈로그 전환(api 라이브): Guardian Angel Pro 이제 $30/365일.
// 2026-12-19 전면 개편(r.24/r.30): 네 카드 한 줄, Rootz 먼저, 각 쌍 내 Lite→Pro;
// r.25 어휘 정리: "구독"/"구독하기" 금지 — 이것들은 "기한이 있는 업그레이드"이며
// 버튼은 "업그레이드"입니다.
import type en from '../en/pricing'

const pricing: typeof en = {
  metaTitle: '가격',
  metaDescription:
    'Guardian Angel 모니터링(LITE $5.00/월, PRO $30.00/년) 및 Rootz — the Android AI Harness(LITE $2.00/월, PRO $15.00/년). 기한이 있는 업그레이드 — 이메일 없음, 비밀번호 없음, 자동 갱신 없음.',
  h1Before: '두 가지 제품. ',
  h1Highlight: '기한이 있는 업그레이드.',
  ledeLines: [
    'Guardian Angel이 기기를 지켜줍니다 — 월간·연간 모니터링 기간.',
    'Rootz — Android AI Harness, 오픈 모델, 기기 내 처리 — 월간 LITE와 연간 PRO 기간으로 전문 도구를 엽니다.',
    '둘 다 같은 프라이버시 우선 계정에서 작동합니다: 이메일도 비밀번호도 없이, 계정 번호만으로. 원할 때 언제든 시간을 추가하세요 — 자동 갱신 없음, 카드 저장 없음.',
  ],
  freeH2Name: '무료',
  freeH2PriceSuffix: ' 영구',
  freeText:
    '브라우저 기기 스캔(읽기 전용 ADB), 부트로더 및 잠금 해제 감지, 루팅 방법 선택, 그리고 전체 가이드 라이브러리 — 계정 불필요.',
  freeCta: '무료로 시작',
  // The mobile Plans screen details mirrored on /pricing (owner
  // order 2027-01-01): the prepaid line, the guarantee wording and
  // the payment note.
  prepaidLine: '모든 요금제는 선불입니다 - 원할 때 언제든 시간을 추가, 자동 갱신 없음, 결제 정보 저장 없음.',
  guaranteeTitle: '14일 환불 보장',
  guaranteeNote: 'PayPal 플랜 구매 시 — 전액 환불, 이유 불문.',
  payNote: 'PayPal 또는 신용/체크카드로 결제 — 은행/체크카드는 PayPal 계정이 필요 없습니다.',
  guardianTiers: [
    {
      badge: 'https://media.rootmyandroid.com/img/brand/guardian-card-lite.webp',
      alt: 'Guardian Angel LITE —— 녹색 로봇, 금색 후광 한 개',
      name: 'Guardian Angel LITE',
      price: '$5.00',
      per: '월',
      features: [
        '설치된 앱 읽기',
        '메시지 읽기',
        '최대 2대 기기 지원',
        '30일 기한 — 언제든 시간 추가',
      ],
      ctaLabel: 'LITE로 업그레이드',
      tag: null,
      featured: false,
    },
    {
      badge: 'https://media.rootmyandroid.com/img/brand/guardian-card-pro.webp',
      alt: 'Guardian Angel PRO —— 녹색 로봇, 금색 후광 두 개',
      name: 'Guardian Angel PRO',
      price: '$30.00',
      per: '년',
      features: [
        'Guardian Angel LITE의 모든 기능',
        '통화 기록 읽기',
        '사진 및 미디어 보기',
        '카메라 및 동영상 보기',
        '최대 5대 기기 지원',
        '365일 기한 — 언제든 시간 추가',
        '언제든 LITE와 PRO 사이 전환',
      ],
      ctaLabel: 'PRO로 업그레이드',
      tag: '추천',
      featured: true,
    },
  ],
  rootzTiers: [
    {
      badge: 'https://media.rootmyandroid.com/img/brand/colonel-soo-staff.webp',
      alt: 'Colonel Soo — SU 엠블럼이 새겨진 지팡이를 든 지혜로운 늙은 안드로이드 로봇',
      name: 'Rootz LITE',
      price: '$2.00',
      per: '월',
      features: [
        '온디바이스 AI — Harness (포함됨, GURU 사용 안 함)',
        '릴레이 터널 + 원격 터미널 — 종단 간 암호화',
        '보안 동기화 클라이언트 — 새 클라이언트를 휴대폰에서 승인',
        '사용량 기반 로그 분석 — 30일 롤링당 10회',
        '루트 상태 점검',
        '암호화 클라우드 백업 — 72시간 임시, 5 GB',
        '30일 기한 — 언제든 시간 추가',
      ],
      ctaLabel: 'LITE로 업그레이드',
      tag: null,
      featured: false,
    },
    {
      badge: 'https://media.rootmyandroid.com/img/brand/colonel-soo-staff.webp',
      alt: 'Colonel Soo — SU 엠블럼이 새겨진 지팡이를 든 지혜로운 늙은 안드로이드 로봇',
      name: 'Rootz PRO',
      price: '$15.00',
      per: '년',
      features: [
        'Rootz LITE의 모든 기능',
        '무제한 로그 분석',
        '터미널 에디터',
        '내 AI 제공자 연결',
        '암호화 클라우드 백업 — 365일 보관, 5 GB',
        '독립적인 1년 기한',
        '모든 Guardian Angel 요금제와 조합 가능 — 단독 사용도 가능',
      ],
      ctaLabel: 'PRO로 업그레이드',
      tag: '추천',
      featured: true,
    },
  ],
  offerSuffix: '기한이 있는 일회성 업그레이드 — 자동 갱신 없음, 저장된 카드 없음.',
  footnotePoints: [
    '모든 업그레이드는 기간 제한형 — 원할 때 언제든 시간을 추가하세요. 자동 갱신 없음, 카드 저장 없음.',
    'Guardian Angel 사용자는 LITE와 PRO를 언제든 전환할 수 있습니다; Rootz PRO는 1년 기간이며 Guardian Angel 플랜과 함께 또는 단독으로 사용할 수 있습니다.',
    'PayPal 또는 신용/체크카드로 결제 — 은행/체크카드는 PayPal 계정이 필요 없습니다.',
    'GURU는 추론 결제 단위일 뿐입니다: 1.00 GURU = $1.00 USD, Gurus 요청에만 사용되고 플랜 시간에는 절대 사용되지 않습니다.',
    '기능 구성은 확정 중입니다 — 위의 라인업이 현재 제공되는 구성입니다.',
  ],
  refundKicker: '환불 정책',
  refundNote: 'PayPal 구매에는 14일 환불 보증이 따릅니다; 암호화폐 결제는 예외적 경우를 제외하고 최종입니다 — ',
  refundLink: '환불 정책',
  faqTitle: '가격 관련 질문',
  faq: [
    {
      q: '무엇이 영원히 무료인가요?',
      a: '스캔 — 웹과 기기 모두 — 영원히 무료입니다. 루팅 가이드도 무료이고, 인간 지원도 계속 무료입니다.',
    },
    {
      q: '플랜 기간이 만료되면Rootz로 완료한 루팅은 그대로 유지됩니다 — 중단되는 것은 유료 서비스뿐입니다. 백업은 정상 주기에 따라 만료됩니다: Rootz LITE는 각 백업을 72시간, Rootz PRO는 365일 보관합니다 — 백업이 만들어진 시점부터 계산되며, 플랜 상태와 무관합니다.',
      a: 'Rootz로 완료한 루팅은 그대로 유지됩니다 — 중단되는 것은 유료 서비스뿐입니다. 백업: Rootz LITE는 72시간, Rootz PRO는 365일 보관합니다.',
    },
    {
      q: '암호화폐 결제 최소 금액은 얼마인가요?',
      a: '$1.00이 제품 최소 금액입니다 — BTC, LTC, XRP, TON 등을 지원합니다. 코인별 최소 금액은 결제 처리사가 설정하며 결제 시점에 다시 확인됩니다.',
    },
    {
      q: 'PayPal로 결제할 수 있나요?',
      a: '네 — PayPal이 account, Rootz, Guardian Angel 페이지에서 암호화폐와 함께 운영 중입니다.',
    },
    {
      q: 'GURU 결제는 어떻게 작동하나요?',
      a: 'GURU는 AI 추론 전용 단위입니다: 자유로운 충전, 원하는 금액, 최소 1.00 GURU = $1.00 USD — 패키지는 없습니다. 추론은 턴당 한 번 과금되며, GURU로 플랜 기간은 절대 구매할 수 없습니다.',
    },
    {
      q: '환불 정책은 어떻게 되나요?',
      a: 'PayPal 구매에는 14일 환불 보장이 적용됩니다 — 전액 환불, 사유 불필요, 구매당 1회. 암호화폐 결제는 좁은 예외를 제외하고 최종 확정되며, GURU energy는 환불되지 않습니다. 전체 정책은 환불 정책 페이지에서 확인하세요.',
    },
    {
      q: '할인이 있나요?',
      a: '없습니다. 표시된 가격이 곧 실제 가격입니다.',
    },
  ],
}

export default pricing
