// src/i18n/es/guru.ts — diccionario de la página de créditos GURU en
// español (/guru): qué es GURU, la RECARGA ABIERTA (orden del propietario
// 2026-12-21: SIN paquetes — cualquier monto, mínimo 1.00 GURU / $1.00) y
// la compra conectada — SOLO CRIPTO (orden 2026-12-19): el riel de
// depósito white-label (/v1/billing/guru/payment) muestra dirección + QR
// vía el DepositPanel compartido. La página de factura alojada de
// NOWPayments jamás se muestra (orden white-label); NOWPayments es solo
// cripto — el único riel de tarjetas en todo el sitio es PayPal en
// /account. Contrato: en/guru.ts. Glosario: GURU no se traduce; los
// precios no se traducen; "stablecoin" está prohibido (el tipo fijo es
// una tasa de conversión fija, no redimibilidad — /resident-gurus + /terms
// llevan el lenguaje de no-reembolso que esta página no debe
// contradecir).
import type en from '../en/guru'

const guru: typeof en = {
  metaTitle: 'Tokens GURU',
  metaDescription:
    'Recarga tu energía GURU — una recarga abierta: agrega cualquier monto, mínimo 1.00 GURU ($1.00), sin renovación automática, acreditado automáticamente.',
  h1: 'Tokens GURU',
  heroImgAlt: 'La mascota robot de Root My Android con capa roja, sosteniendo en alto un rayo amarillo crepitante — energía GURU.',
  lead:
    'GURU es la energía de pago por uso que alimenta a los agentes de IA de Root My Android. Cada turno del agente se presupuesta antes de ejecutarse — un cargo estimado que tú apruebas — y se liquida desde esta energía con un recibo detallado.',
  pegNote:
    'La tasa es fija: 1.00 GURU = $1.00. GURU es una recarga abierta — agrega cualquier monto, mínimo 1.00 GURU ($1.00). Sin niveles, sin descuentos, sin renovación automática. La inferencia se cobra una vez por turno.',
  scopeNote:
    'GURU compra solo turnos de agentes de IA. Nunca compra tiempo de plan y nunca se convierte en días de plan.',
  nonRefundableNote:
    'Las recargas de energía GURU no son reembolsables. Los cargos presupuestados son estimaciones — el recibo muestra el cargo real.',
  topUpH2: 'Elige tu monto',
  amountLabel: 'Monto de la recarga (USD)',
  amountHint:
    'Cualquier monto, mínimo $1.00 — recibes 1.00 GURU por cada $1.00. USD y GURU son 1:1.',
  amountPlaceholder: '1.00',
  payH2: 'Paga con cripto',
  payNote:
    'GURU se compra con cripto desde tu propia cartera — la dirección de depósito y el QR se muestran aquí mismo, y no se cobra nada hasta que la red confirma. (Orden del propietario 2026-12-19: cripto es la única forma de comprar GURU.)',
  coinLabel: 'Moneda',
  coinChips: [
    { ticker: 'btc', label: 'Bitcoin (BTC)' },
    { ticker: 'xmr', label: 'Monero (XMR)' },
    { ticker: 'zec', label: 'Zcash (ZEC)' },
    { ticker: 'bch', label: 'Bitcoin Cash (BCH)' },
    { ticker: 'ltc', label: 'Litecoin (LTC)' },
  ],
  coinHint: 'El ticker de la moneda que enviarás, p. ej. ltc.',
  onRampCashApp: 'Cash App',
  onRampRobinhood: 'Robinhood',
  onRampH2: '¿Nuevo en cripto?',
  onRampBody: 'Apps de EE. UU. como estas te permiten comprar cripto con tarjeta o transferencia bancaria — luego envíala a la dirección de depósito que se muestra aquí.',
  onRampFine: 'No estamos afiliados a ellas; cualquier exchange en el que confíes sirve.',
  refundKicker: 'Política de reembolsos',
  refundLink: 'Política de reembolsos',
  refundNote: 'Los pagos con cripto son definitivos por diseño — nuestras contadas excepciones y la garantía de 14 días para PayPal están en nuestra ',
  buyBtn: 'Continuar',
  buyBtnBusy: 'Trabajando…',
  signInLead: 'Tu energía GURU está ligada a un número de cuenta.',
  signInCta: 'Inicia sesión primero en la página de cuenta — y vuelve a recargar.',
  signInLink: 'Abrir tu cuenta',
  errNoAccount: 'No se encontró ningún número de cuenta en este dispositivo. Inicia sesión primero en la página de cuenta.',
  errAmount: 'Ingresa un monto de recarga de al menos $1.00 (p. ej. 2.50).',
  errCoin: 'Ingresa la moneda que enviarás, p. ej. ltc.',
  errPayment:
    'No se pudo crear la solicitud de depósito. Revisa el ticker de la moneda e inténtalo de nuevo en un momento.',
  errNetwork: 'Error de red. ¿Se puede alcanzar la API?',
  back: 'Volver a los agentes de IA',
}

export default guru
