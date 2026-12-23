// src/i18n/zh/pay.ts — 中文（简体）支付页词典。契约见 en/pay.ts。
// 产品名与 "Step N of 3" 的数字格式保留；st*/step*/msg*/err* 键是运行时
// 文案（脚本从 data-* 属性读取）。
import type en from '../en/pay'

const pay: typeof en = {
  metaTitle: '支付',
  metaDescription: '完成你的 Root My Android 支付：充值地址、二维码与实时确认状态。',
  h1: '支付',
  lead: '向下面的地址准确转账。网络确认后，你的付款会自动到账。',
  loading: '正在加载支付信息',
  back: '返回你的账户',
  panelH2: '完成支付',
  refundKicker: '退款政策',
  refundLink: '退款政策',
  refundNote: '加密货币支付在设计上不可撤销——我们的少数例外和 PayPal 的 14 天保证详见',
  copyBtn: '复制',
  copied: '已复制',
  qrAlt: '支付二维码',
  statusWaiting: '等待付款',
  checkNow: '立即检查',
  explorer: '在区块浏览器中查看地址',
  close: '关闭',
  stWaiting: '等待你的交易进入网络——交易广播后，检测通常需要几分钟。',
  stConfirming: '已在网络上检测到付款——等待确认…',
  stPartiallyPaid: '已收到部分付款——请向同一地址补足剩余金额。',
  stSending: '已确认——正在为你的账户入账…',
  step1: '第 1 步，共 3 步——等待检测到你的交易',
  step2: '第 2 步，共 3 步——已检测到交易，正在确认',
  step3: '第 3 步，共 3 步——完成',
  msgConfirmed: '付款已确认——已计入你的账户。',
  msgCredited: '已收到付款——余额已入账。',
  errNoId: '此链接中没有支付标识。请从账户页发起新的结算。',
  errInvalidId: '这看起来不是有效的支付标识。',
  errExpired: '无法加载该支付。它可能已过期。',
  errNetwork: '网络错误。API 是否可达？',
}

export default pay
