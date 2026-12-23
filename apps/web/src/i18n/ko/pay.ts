// src/i18n/ko/pay.ts — 한국어 결제 페이지 사전. 계약은 en/pay.ts.
// st*/step*/msg*/err* 키는 런타임 문자열입니다 (스크립트가 data-*
// 속성에서 읽음).
import type en from '../en/pay'

const pay: typeof en = {
  metaTitle: '결제',
  metaDescription: 'Root My Android 결제를 완료하세요: 입금 주소, QR 코드, 실시간 확인 상태.',
  h1: '결제',
  lead: '아래 주소로 정확한 금액을 보내세요. 네트워크가 확인하면 결제가 자동으로 반영됩니다.',
  loading: '결제 정보를 불러오는 중',
  back: '계정으로 돌아가기',
  panelH2: '결제 완료하기',
  refundKicker: '환불 정책',
  refundLink: '환불 정책',
  refundNote: '암호화폐 결제는 설계상 최종입니다 — 몇 안 되는 예외와 PayPal 14일 환불 보증은 ',
  copyBtn: '복사',
  copied: '복사됨',
  qrAlt: '결제 QR 코드',
  statusWaiting: '결제 대기 중',
  checkNow: '지금 확인',
  explorer: '블록 탐색기에서 주소 보기',
  close: '닫기',
  stWaiting: '트랜잭션이 네트워크에 도달하기를 기다리는 중 — 전송 후 감지까지는 보통 몇 분 걸립니다.',
  stConfirming: '네트워크에서 결제가 감지됨 — 확인 대기 중…',
  stPartiallyPaid: '일부 결제가 접수되었습니다 — 같은 주소로 나머지 금액을 보내세요.',
  stSending: '확인됨 — 계정에 반영하는 중…',
  step1: '3단계 중 1단계 — 트랜잭션 감지 대기 중',
  step2: '3단계 중 2단계 — 트랜잭션 감지됨, 확인 중',
  step3: '3단계 중 3단계 — 완료',
  msgConfirmed: '결제가 확인되었습니다 — 계정에 반영되었습니다.',
  msgCredited: '결제가 접수되었습니다 — 계정 잔액에 반영되었습니다.',
  errNoId: '이 링크에는 결제 식별자가 없습니다. 계정 페이지에서 새 결제를 시작하세요.',
  errInvalidId: '유효한 결제 식별자로 보이지 않습니다.',
  errExpired: '결제를 불러올 수 없습니다. 만료되었을 수 있습니다.',
  errNetwork: '네트워크 오류입니다. API에 접근할 수 있나요?',
}

export default pay
