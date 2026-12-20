// src/i18n/zh/guru.ts — zh dictionary for the /guru credits page.
// Typed against the English contract (typeof en). Glossary: GURU、Sage、
// The Elder never translated; prices stay Western Arabic numerals.
import type en from '../en/guru'

const guru: typeof en = {
  metaTitle: 'GURU 点数',
  metaDescription:
    '为你的 GURU 余额充值——这是 Root My Android AI 代理的按次计费点数。固定套餐，无自动续费，到账自动完成。',
  h1: 'GURU 点数',
  lead:
    'GURU 是驱动 Root My Android AI 代理的按次计费点数。每次代理运行前都会先给出报价——一个由你确认的预估扣费——并从该余额结算，附逐笔收据。',
  pegNote:
    '汇率固定：1 GURU = $1.00。套餐一口价——没有分层，没有折扣，没有自动续费。',
  scopeNote: 'GURU 只用于购买 AI 代理服务。它不能购买套餐时间，也不能换算成套餐天数。',
  nonRefundableNote: 'GURU 余额充值不可退款。报价是预估值——收据显示实际扣费。',
  packsH2: '选择套餐',
  pack5: '5 GURU',
  pack20: '20 GURU',
  pack30: '30 GURU',
  pack5Sub: '$5.00',
  pack20Sub: '$20.00',
  pack30Sub: '$30.00',
  payH2: '用加密货币支付',
  payNote:
    'GURU 点数仅支持加密货币购买，从你自己的钱包支付——充值地址和二维码就在本页显示，网络确认前不会产生任何扣费。（2026-12-19 号主裁定：加密货币是购买 GURU 的唯一途径。）',
  coinLabel: '币种',
  coinHint: '你要发送的代币符号，例如 dash。',
  onRampPre: '初次接触加密货币？美国的 ',
  onRampCashApp: 'Cash App',
  onRampMid: ' 和 ',
  onRampRobinhood: 'Robinhood',
  onRampPost: ' 等应用支持用银行卡或银行转账购买加密货币——然后发送到此处显示的充值地址即可。我们与其并无关联；任何你信任的交易所都可以。',
  buyBtn: '继续',
  buyBtnBusy: '处理中…',
  signInLead: 'GURU 点数绑定到账号号码。',
  signInCta: '请先在账号页面登录，然后再回来充值。',
  signInLink: '打开你的账号',
  errNoAccount: '本设备上未找到账号号码。请先在账号页面登录。',
  errPack: '请先选择一个套餐。',
  errCoin: '请输入你要发送的币种，例如 dash。',
  errPayment: '无法创建充值请求。请检查币种符号并稍后重试。',
  errNetwork: '网络错误。API 是否可达？',
  back: '返回 AI 代理页面',
}

export default guru
