// src/i18n/es/pay.ts — diccionario de la página de pago en español
// (cubierta por /pay y por /account/payment/<id> vía el rewrite de
// Pages). Contrato: en/pay.ts. Las entidades HTML (&hellip;, &#8599;)
// viven en el markup — los valores del diccionario solo llevan palabras.
// Las claves st*/step*/msg* son textos en tiempo de ejecución del script
// de depósito (src/scripts/deposit.ts los lee de atributos data-*); las
// err* son de payment.ts.
import type en from '../en/pay'

const pay: typeof en = {
  metaTitle: 'Pago',
  metaDescription:
    'Completa tu pago de Root My Android: dirección de depósito, código QR y estado de confirmación en vivo.',
  h1: 'Pago',
  lead: 'Envía el monto exacto a la dirección de abajo. Tu pago se acredita automáticamente cuando la red confirma.',
  loading: 'Cargando el pago',
  back: 'Volver a tu cuenta',
  panelH2: 'Completa tu pago',
  refundKicker: 'Política de reembolsos',
  refundLink: 'Política de reembolsos',
  refundNote: 'Los pagos con cripto son definitivos por diseño — nuestras contadas excepciones y la garantía de 14 días para PayPal están en nuestra ',
  copyBtn: 'Copiar',
  copied: 'Copiado',
  qrAlt: 'Código QR del pago',
  statusWaiting: 'Esperando el pago',
  checkNow: 'Comprobar ahora',
  explorer: 'Ver la dirección en el explorador de bloques',
  close: 'Cerrar',
  stWaiting:
    'Esperando que tu transacción llegue a la red — una vez emitida, la detección suele tardar un par de minutos.',
  stConfirming: 'Pago detectado en la red — esperando confirmaciones…',
  stPartiallyPaid: 'Pago parcial recibido — envía el monto restante a la misma dirección.',
  stSending: 'Confirmado — acreditando en tu cuenta…',
  step1: 'Paso 1 de 3 — esperando detectar tu transacción',
  step2: 'Paso 2 de 3 — transacción detectada, confirmando',
  step3: 'Paso 3 de 3 — completado',
  msgConfirmed: 'Pago confirmado — acreditado en tu cuenta.',
  msgCredited: 'Pago recibido — tu saldo ha sido acreditado.',
  errNoId: 'Este enlace no trae un id de pago. Inicia un nuevo pago desde tu página de cuenta.',
  errInvalidId: 'Eso no parece un id de pago válido.',
  errExpired: 'No se pudo cargar ese pago. Puede haber expirado.',
  errNetwork: 'Error de red. ¿Se puede alcanzar la API?',
}

export default pay
