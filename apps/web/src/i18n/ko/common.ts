// src/i18n/ko/common.ts — 한국어 chrome 사전. 계약과 용어집은 en/common.ts 참조
// (브랜드명·제품명·요금제명·서드파티 명칭·명령어/경로·가격은 번역하지 않음).
import type en from '../en/common'

const common: typeof en = {
  metaDescription:
    'Root My Android — 브라우저에서 Android 기기를 스캔하고 루팅 / 업그레이드 계획을 받으세요. 이메일도 비밀번호도 필요 없습니다. 간단한 기한이 있는 업그레이드.',
  navGuides: '가이드',
  navRoms: '롬',
  navGurus: 'Gurus',
  navPricing: '가격',
  modalDismiss: '확인',
  modalWarn: '잠깐만요',
  modalOk: '확인되었습니다',
  navScan: '지금 스캔',
  navAccount: '내 계정',
  langLabel: '언어',
  footerTagline:
    'Android 기기를 스캔하고 루팅 / 업그레이드 계획을 받으세요. 이메일도 비밀번호도 필요 없습니다.',
  navExplore: '탐색',
  footerAbout: '소개',
  themeLight: '라이트',
  themeDark: '다크',
  themeSystem: '시스템',
  footerProduct: '제품',
  footerResources: '리소스',
  footerModels: '모델',
  footerLegal: '법적 정보',
  footerAccount: '내 계정',
  footerScan: '스캔',
  footerGuides: '가이드',
  footerCommandGuard: 'CommandGuard',
  footerMasterKey: 'Master Key',
  footerWhy: '왜 루팅하나요?',
  footerRoms: '롬',
  footerDevices: '기기',
  footerKernels: 'Kernels',
  footerRootz: 'Rootz',
  footerGa: 'Guardian Angel',
  footerGurus: 'Gurus',
  footerPricing: '가격',
  footerHarness: 'Harness',
  footerParents: '학부모용',
  footerAgents: 'AI 에이전트용',
  footerMcp: 'MCP',
  footerTerms: '이용약관',
  footerPrivacy: '개인정보 처리방침',
  footerRefunds: '환불 정책',
  // Keep Android Open 캠페인 배너(사실 확인 출처는 en/common.ts 참조).
  bannerText:
    'Google은 인증된 Android 기기의 모든 앱이 Google 인증 개발자가 제공해야 하도록 요구할 예정입니다. 전 세계 적용은 2027년에 시작됩니다. 휴대폰이 곧 온전히 여러분의 것이 아니게 됩니다.',
  bannerDismiss: '배너 닫기',
  bannerCountdown:
    '앱 잠금까지 <strong>{n}</strong>일 남았습니다. 전 세계 적용은 2027년에 시작됩니다. 휴대폰이 곧 온전히 여러분의 것이 아니게 됩니다.',
  bannerPostDeadline: '앱 잠금 전 세계 적용이 시작되었습니다 — Android를 열어두세요.',
  // The plans-vs-GURU plain-English box (owner ruling 2026-12-26,
  // verbatim): plans lead, GURU is the secondary purchase — the
  // two-currency system legible in one read.
  plansBox: '플랜은 도구 시간을 살니다. GURU는 AI 사고를 살니다. 둘 다 선불, 어느 것도 갱신되지 않습니다.',

  // The "Shipped in the open" trust strip (owner ruling 2026-12-26, the
  // marketing review): the four VERIFIABLE trust facts at every money
  // moment — facts only; testimonials are never quoted without a source.
  trustStripTitle: '투명하게 공개 배포',
  trustOpen: '오픈소스',
  trustOpenSub: '앱 전체와 이 사이트, 코드는 GitHub에 공개',
  trustFdroid: 'F-Droid 등재',
  trustFdroidSub: 'F-Droid 저장소의 검증되고 재현 가능한 빌드',
  trustNoTrack: '제3자 추적 없음',
  trustNoTrackSub: '퍼스트 파티만, 동의 시에만 — 기본적으로 무엇도 모르게 전송하지 않습니다',
  trustRefund: '14일 환불 보장',
  trustRefundSub: 'PayPal 플랜 구매 시 — 전액 환불, 이유 불문',

}

export default common
