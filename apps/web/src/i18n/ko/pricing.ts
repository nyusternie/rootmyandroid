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
        '72시간 암호화 클라우드 백업(5 GB)',
        '최대 2대 기기 지원',
        '30일 기한 — 언제든 시간 추가',
      ],
      ctaLabel: '업그레이드',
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
        '영구 암호화 클라우드 백업(5 GB)',
        '365일 기한 — 언제든 시간 추가',
        '언제든 LITE와 PRO 사이 전환',
      ],
      ctaLabel: '업그레이드',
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
        '사용량 기반 로그 분석',
        '루트 상태 점검',
        '온디바이스 AI — Harness (포함됨, GURU 사용 안 함)',
        '30일 기한 — 언제든 시간 추가',
      ],
      ctaLabel: '업그레이드',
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
        '로그 분석',
        '온디바이스 AI — Harness (포함됨, GURU 사용 안 함)',
        '독립적인 1년 기한',
        '모든 Guardian Angel 요금제와 조합 가능 — 단독 사용도 가능',
      ],
      ctaLabel: '업그레이드',
      tag: '추천',
      featured: true,
    },
  ],
  offerSuffix: '기한이 있는 일회성 업그레이드 — 자동 갱신 없음, 저장된 카드 없음.',
  footnotePoints: [
    '모든 업그레이드는 기간 제한형 — 원할 때 언제든 시간을 추가하세요. 자동 갱신 없음, 카드 저장 없음.',
    'Guardian Angel 사용자는 LITE와 PRO를 언제든 전환할 수 있습니다; Rootz PRO는 1년 기간이며 Guardian Angel 플랜과 함께 또는 단독으로 사용할 수 있습니다.',
    'PayPal(카드) 또는 암호화폐로 결제 — 결제는 Rootz, Guardian Angel, 계정 페이지에서 이루어집니다.',
    'GURU는 추론 결제 단위일 뿐입니다: 1.00 GURU = $1.00, Gurus 요청에만 사용되고 플랜 시간에는 절대 사용되지 않습니다.',
    '기능 구성은 확정 중입니다 — 위의 라인업이 현재 제공되는 구성입니다.',
  ],
  refundKicker: '환불 정책',
  refundNote: 'PayPal 구매에는 14일 환불 보증이 따릅니다; 암호화폐 결제는 예외적 경우를 제외하고 최종입니다 — ',
  refundLink: '환불 정책',
}

export default pricing
