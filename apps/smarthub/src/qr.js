// apps/smarthub/src/qr.js — the QR renderer (qrcode-generator, the same
// library the web deposit page uses: apps/web/src/scripts/deposit.ts).
import qrcode from 'qrcode-generator'

export function qrSvg(text, cellSize = 6, margin = 2) {
  const qr = qrcode(0, 'M')
  qr.addData(text)
  qr.make()
  return qr.createSvgTag({ cellSize, margin, scalable: true })
}
