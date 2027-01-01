// src/i18n/es/account.ts — diccionario de la página de cuenta en
// español. Contrato: en/account.ts. Los números de cuenta y los nombres
// de producto (Root My Android, Guardian Angel, Rootz, Rootz PRO) no se
// traducen (glosario de AGENTS.md). Las claves con segmentos divididos
// (leadPre/Is/Post, devFup*, timeNote*) existen porque los enlaces
// inline y el <em> viven en el markup — el mismo patrón de claves
// divididas de home.ts. Las claves msg* son mensajes en tiempo de
// ejecución del script /account (src/scripts/account.ts los lee de
// atributos data-msg-*).
import type en from '../en/account'

const account: typeof en = {
  metaTitle: 'Cuenta',
  metaDescription:
    'Tu cuenta de Root My Android: crea un número de cuenta y agrega tiempo. Sin correo, sin contraseña.',
  h1: 'Tu cuenta',
  leadPre: 'Sin correo. Sin contraseña. Tu número de cuenta de 16 dígitos ',
  leadIs: 'es',
  leadPost: ' tu cuenta — guárdalo bien.',
  numH2: 'Número de cuenta',
  numPlaceholder: '1234 5678 9012 3456',
  lookupBtn: 'Buscar',
  createBtn: 'Generar cuenta nueva',
  balanceLabel: 'Saldo',
  daysUnit: 'días',
  actH: 'Actividad reciente de GURU',
  actTopup: 'Recarga de GURU',
  actSage: 'Turno de Sage',
  actElder: 'Turno de The Elder',
  actReferral: 'Recompensa por referido',
  actVoucher: 'Vale canjeado',
  actOther: 'Actividad de GURU',
  actAfter: 'Saldo {balance}',
  devicesH2: 'Tus dispositivos',
  devicesNote:
    'Los teléfonos emparejados con esta cuenta. Ambas páginas piden el mismo número de 16 dígitos — el número de cuenta es la credencial, y aquí no se guarda nada más.',
  devicesGuardian: 'Dispositivos Guardian Angel',
  devicesRootz: 'Terminal Rootz',
  devLinkGuardian: 'Guardian Angel',
  devFupMid: ' abre un shell cifrado de extremo a extremo en un dispositivo Rootz emparejado. ',
  devLinkTerminal: 'Terminal',
  devFupEnd: 'lista los teléfonos administrados y cuándo se emparejó cada uno; los ajustes en el dispositivo viven en la app.',
  timeH2: 'Agrega tiempo a tu plan',
  timeNoteA:
    'Cada plan es una mejora con límite de plazo: agrega tiempo cuando quieras — sin renovación automática, sin tarjeta guardada. Mira ',
  timeLinkPricing: 'Precios',
  timeNoteB: ' para la alineación vigente. El pago va abajo — los pagos con tarjeta van por PayPal.',
  planLabel: 'Elige un plan',
  pendingH2: 'Pedido pendiente',
  pendingText: 'Tu pedido de {plan} sigue esperando — termínalo aquí.',
  pendingBtn: 'Pagar con PayPal',
  plans: [
    { id: 'rootz_lite', name: 'Rootz LITE', sub: '$2.00 · 30 días' },
    { id: 'rootz_pro', name: 'Rootz PRO', sub: '$15.00 · 365 días' },
    { id: 'guardian_lite', name: 'Guardian Angel LITE', sub: '$5.00 · 30 días' },
    { id: 'guardian_pro', name: 'Guardian Angel PRO', sub: '$30.00 · 365 días' },
  ],
  refundKicker: 'Política de reembolsos',
  cardNote: 'Paga con PayPal o con tarjeta de crédito o débito — para pagar con tarjeta no necesitas cuenta de PayPal.',
  payeeNote: 'Pagos recibidos por House of SDOT, LLC',
  refundLink: 'Política de reembolsos',
  refundNote: 'Las compras con PayPal llevan nuestra garantía de devolución de 14 días; los pagos con cripto son definitivos salvo contadas excepciones — consulta la ',
  checkoutNote:
    'El monto y el plazo exactos del plan los fija el servidor al crear la orden — los datos de tarjeta jamás tocan nuestros servidores.',
  errNoAccountCheckout: 'Ingresa primero tu número de cuenta — luego elige un plan.',
  errCheckoutStart: 'No se pudo iniciar el pago. Inténtalo de nuevo en un momento.',
  errCapture: 'El pago fue aprobado pero la captura falló — tu cuenta se acredita automáticamente por el procesador de pagos; no hay nada que reintentar.',
  errSdkLoad: 'El pago con tarjeta no pudo cargar. Inténtalo de nuevo en un momento.',
  errCheckoutWorking: 'Abriendo PayPal…',
  errCancelledCheckout: 'Pago cancelado. No se hizo ningún cargo.',
  payUnavailable: 'El pago con tarjeta no está disponible en esta cuenta en este momento.',
  msgCaptured: 'Pago confirmado — tiempo del plan agregado a tu cuenta.',
  auditH2: 'Auditoría del dispositivo',
  auditNote:
    'Escanea cualquier dispositivo en tiempo real — y mira qué apps de un dispositivo Android están realmente cubiertas por copia de seguridad, y cuáles están a un teléfono perdido de perderlo todo.',
  auditBtn: 'Abrir la auditoría del dispositivo',
  inviteH2: 'Invita a un amigo',
  inviteNote:
    'Comparte tu enlace de invitación — cuando un amigo vincula tu código, las recompensas de referidos acreditan a ambos a medida que se cumplen sus hitos (primer escaneo, mejoras de plan).',
  inviteCodeLabel: 'Tu código de invitación',
  inviteEarnedLabel: 'Recompensas de referidos ganadas:',
  inviteEarnedUnit: 'GURU',
  inviteTrackBtn: 'Ver recompensas',
  inviteCopyBtn: 'Copiar enlace de invitación',
  msgInviteLinked: 'Invitación vinculada — las recompensas se abonarán a ambas cuentas a medida que se completen los hitos.',
  msgInviteBad: 'Este código de invitación no se reconoce — no se vinculó.',
  msgInviteSelf: 'Este código de invitación ya pertenece a esta cuenta.',
  msgInviteTaken: 'Esta cuenta ya tiene una invitación vinculada — una por cuenta, para siempre.',
  msgInviteFail: 'No se pudo vincular la invitación. Inténtalo de nuevo en un momento.',
  msgInviteCopied: 'Enlace de invitación copiado.',
  cryptoNote:
    'Paga con cripto — BTC, LTC, XRP, TON y 14 monedas más. Elige un plan y luego una moneda; el monto exacto lo fija el servidor.',
  coinChips: [
    { ticker: 'btc', label: 'Bitcoin (BTC)' },
    { ticker: 'xmr', label: 'Monero (XMR)' },
    { ticker: 'zec', label: 'Zcash (ZEC)' },
    { ticker: 'bch', label: 'Bitcoin Cash (BCH)' },
    { ticker: 'ltc', label: 'Litecoin (LTC)' },
  ],
  coinPlaceholder: 'busca otra moneda, p. ej. usdttrc20',
  coinSearchLabel: 'Buscar otra moneda',
  cryptoBtn: 'Pagar con cripto',
  errNoPlan: 'Elige primero un plan — toca una de las tarjetas de arriba (la ✓ marca tu elección) y luego paga con PayPal o tarjeta.',
  errCryptoPickPlan: 'Elige primero un plan — toca una de las tarjetas de arriba (la ✓ marca tu elección) y luego elige una moneda abajo.',
  errCryptoCoin: 'Ingresa un ticker de moneda, p. ej. btc o usdttrc20.',
  errCryptoWorking: 'Creando el pago…',
  errCryptoInvalid: 'Revisa el plan y el ticker de la moneda — p. ej. btc o usdttrc20.',
  errCryptoDown: 'El pago con cripto no está disponible ahora. Inténtalo de nuevo en un momento.',
  errCryptoFail: 'No se pudo crear el pago — esa moneda puede estar temporalmente no disponible. Prueba otra moneda.',
  msgCryptoCredited: 'Pago recibido — el tiempo del plan ha sido agregado a tu cuenta.',
  msgSaved: 'Guarda este número — es la única forma de acceder a tu cuenta.',
  msgCreateFail: 'No se pudo crear la cuenta. Inténtalo de nuevo.',
  msgNetwork: 'Error de red. ¿Se puede alcanzar la API?',
  msgNotFound: 'Cuenta no encontrada. Revisa el número e inténtalo de nuevo.',
  msgInvalidNumber: 'Eso no parece un número de cuenta válido de 16 dígitos.',
  msgLookupFail: 'La búsqueda falló.',
  msgPaid: 'Pago recibido — tu saldo se actualizará en breve.',
  msgPaidConfirming: 'Confirmando tu pago…',
  msgCancelled: 'Pago cancelado. No se hizo ningún cargo.',
}

export default account
