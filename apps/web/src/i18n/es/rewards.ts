// src/i18n/es/rewards.ts — /rewards, diccionario español 1:1 con el inglés.
import type { Rewards } from '../en/rewards'

export const rewards: Rewards = {
  title: 'Recompensas por referidos',
  description: 'Consulta tu código de invitación, tus recompensas por referidos y cómo cada hito de tus amigos abona tu energía de GURU.',
  h2: 'Sigue tus recompensas por referidos',
  accountLine: 'Tus recompensas siguen la cuenta con la que iniciaste sesión en la página de cuenta.',
  noAccountPre: 'Aún no hay cuenta — crea una o consulta la tuya en la página de cuenta.',
  noAccountLink: 'Ir a la página de cuenta',
  codeLabel: 'Tu código de invitación',
  earnedLabel: 'Recompensas por referidos ganadas:',
  earnedUnit: 'GURU',
  noCode: 'Esta cuenta aún no tiene código de invitación.',
  copyBtn: 'Copiar enlace de invitación',
  msgClipboard: 'Portapapeles no disponible — el enlace se muestra abajo.',
  msgCopied: 'Enlace de invitación copiado.',
  msgNotFound: 'Cuenta no encontrada. Revisa el número e inténtalo de nuevo.',
  msgLookupFail: 'La consulta falló.',
  msgNetwork: 'Error de red. ¿Se puede acceder a la API?',
  historyH2: 'Tus referidos',
  historyNote: 'Amigos que vincularon tu código de invitación — y los hitos que abonaron recompensas.',
  historyPending: 'El seguimiento por amigo está en camino — el total de arriba es real y está al día.',
  historyEmpty: 'Aún no hay referidos — comparte tu enlace de invitación.',
  mScan: 'Primer análisis',
  mMonthly: 'Plan mensual',
  mGuardianPro: 'Plan Guardian Pro',
  mRootzPro: 'Plan Rootz Pro',
  mRootzLite: 'Plan Rootz Lite',
  mPending: 'abono pendiente',
  boundLabel: 'vinculado',
  howH2: 'Cómo funciona',
  howItems: [
    'Comparte tu enlace de invitación — un amigo vincula tu código a su cuenta. Una invitación por cuenta, para siempre.',
    'Cuando sus hitos se completan (primer análisis, mejoras de plan), las recompensas se abonan a AMBAS cuentas.',
    'Las recompensas llegan a tu energía de GURU — la misma que usan los Gurus residentes.',
  ],
}

export default rewards
