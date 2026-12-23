// src/i18n/zh/guru.ts — zh dictionary for the /guru tokens page.
// Typed against the English contract (typeof en). Glossary: GURU、Sage、
// The Elder never translated; prices stay Western Arabic numerals.
import type en from '../en/guru'

const guru: typeof en = {
  metaTitle: 'GURU 代币',
  metaDescription:
    '为你的 GURU 能量充值——开放充值：任意金额，最低 1.00 GURU（$1.00），无自动续费，到账自动完成。',
  h1: 'GURU 代币',
  heroImgAlt: 'Root My Android 的红披风机器人吉祥物高举噼啪作响的黄色闪电——GURU 能量。',
  lead:
    'GURU 是驱动 Root My Android AI 代理的按次计费能量。每次代理运行前都会先给出报价——一个由你确认的预估扣费——并从该能量结算，附逐笔收据。',
  pegNote:
    '汇率固定：1.00 GURU = $1.00。GURU 是开放充值——任意金额，最低 1.00 GURU（$1.00）。没有分层，没有折扣，没有自动续费。推理按次计费。',
  scopeNote: 'GURU 只用于购买 AI 代理服务。它不能购买套餐时间，也不能换算成套餐天数。',
  nonRefundableNote: 'GURU 能量充值不可退款。报价是预估值——收据显示实际扣费。',
  topUpH2: '选择金额',
  amountLabel: '充值金额（USD）',
  amountHint: '任意金额，最低 $1.00——每 $1.00 兑换 1.00 GURU。USD 与 GURU 为 1:1。',
  amountPlaceholder: '1.00',
  payH2: '用加密货币支付',
  payNote:
    'GURU 仅支持加密货币购买，从你自己的钱包支付——充值地址和二维码就在本页显示，网络确认前不会产生任何扣费。（2026-12-19 号主裁定：加密货币是购买 GURU 的唯一途径。）',
  coinLabel: '币种',
  coinChips: [
    { ticker: 'btc', label: 'Bitcoin (BTC)' },
    { ticker: 'xmr', label: 'Monero (XMR)' },
    { ticker: 'zec', label: 'Zcash (ZEC)' },
    { ticker: 'bch', label: 'Bitcoin Cash (BCH)' },
    { ticker: 'ltc', label: 'Litecoin (LTC)' },
  ],
  coinHint: '你要发送的代币符号，例如 ltc。',
  onRampCashApp: 'Cash App',
  onRampRobinhood: 'Robinhood',
  onRampH2: '初次接触加密货币？',
  onRampBody: '这类美国应用支持用银行卡或银行转账购买加密货币——然后发送到此处显示的充值地址即可。',
  onRampFine: '我们与其并无关联；任何你信任的交易所都可以。',
  refundKicker: '退款政策',
  refundLink: '退款政策',
  refundNote: '加密货币支付在设计上不可撤销——我们的少数例外和 PayPal 的 14 天保证详见',
  buyBtn: '继续',
  buyBtnBusy: '处理中…',
  signInLead: '你的 GURU 能量绑定到账号号码。',
  signInCta: '请先在账号页面登录，然后再回来充值。',
  signInLink: '打开你的账号',
  errNoAccount: '本设备上未找到账号号码。请先在账号页面登录。',
  errAmount: '请输入至少 $1.00 的充值金额（例如 2.50）。',
  errCoin: '请输入你要发送的币种，例如 ltc。',
  errPayment: '无法创建充值请求。请检查币种符号并稍后重试。',
  errNetwork: '网络错误。API 是否可达？',
  back: '返回 AI 代理页面',
}

export default guru
