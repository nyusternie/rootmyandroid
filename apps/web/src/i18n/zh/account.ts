// src/i18n/zh/account.ts — 中文（简体）账户页词典。契约见
// en/account.ts。账户号码格式与产品名（Root My Android、
// Guardian Angel、Rootz、Rootz Pro）不翻译。
import type en from '../en/account'

const account: typeof en = {
  metaTitle: '账户',
  metaDescription: '你的 Root My Android 账户：创建账户号码并充值时间。无需邮箱，无需密码。',
  h1: '你的账户',
  leadPre: '无需邮箱。无需密码。你的 16 位账户号码',
  leadIs: '就是',
  leadPost: '你的账户——请妥善保管。',
  numH2: '账户号码',
  numPlaceholder: '1234 5678 9012 3456',
  lookupBtn: '查询',
  createBtn: '生成新账户',
  balanceLabel: '余额',
  daysUnit: '天',
  devicesH2: '你的设备',
  devicesNote:
    '与此账户配对的手机。两个页面都要求输入同一个 16 位号码——账户号码即凭证，这里不存储任何其他信息。',
  devicesGuardian: 'Guardian Angel 设备',
  devicesRootz: 'Rootz Terminal',
  devLinkGuardian: 'Guardian Angel',
  devFupMid: '列出受管理的手机及其配对时间；设备端设置保留在应用中。',
  devLinkTerminal: 'Terminal',
  devFupEnd: '在已配对的 Rootz 设备上打开端到端加密的 shell。',
  timeH2: '增加时间',
  timeNoteA: '每个套餐都是有期限的升级：随时加时间——不自动续费，不保存银行卡。参见',
  timeLinkPricing: '定价',
  timeNoteB: '了解当前产品。下方即可直接结算——银行卡支付通过 PayPal 进行。',
  planLabel: '选择方案',
  plans: [
    { id: 'monthly', name: 'Guardian Angel Lite', sub: '$5.00 · 30 天' },
    { id: 'guardian_pro', name: 'Guardian Angel Pro', sub: '$30.00 · 365 天' },
    { id: 'rootz_lite', name: 'Rootz Lite', sub: '$2.50 · 30 天' },
    { id: 'rootz_pro', name: 'Rootz Pro', sub: '$15.00 · 365 天' },
  ],
  checkoutNote:
    '订单创建时，确切的方案金额与期限由服务端设定——银行卡信息永远不会经过我们的服务器。',
  errNoAccountCheckout: '请先在上方输入账号号码，然后再选择方案。',
  errCheckoutStart: '无法开始结算。请稍后重试。',
  errCapture: '付款已批准但确认失败——支付处理器会自动为你的账户入账，无需重试。',
  errSdkLoad: '银行卡结账无法加载。请稍后重试。',
  errCancelledCheckout: '结算已取消。未产生任何扣费。',
  payUnavailable: '当前账户暂无法使用银行卡结账。',
  msgCaptured: '付款已确认——方案时间已加入你的账户。',
  auditH2: '设备审计',
  auditNote: '实时扫描任意设备——查看 Android 设备上哪些应用真正受备份保护，哪些离丢失只差一部手机。',
  auditBtn: '打开设备审计',
  inviteH2: '邀请好友',
  inviteNote:
    '分享你的邀请链接——好友绑定你的邀请码后，双方的推荐奖励会随着对方的里程碑（首次扫描、套餐升级）逐一到账。',
  inviteCodeLabel: '你的邀请码',
  inviteEarnedLabel: '已获得推荐奖励：',
  inviteEarnedUnit: 'GURU',
  inviteCopyBtn: '复制邀请链接',
  msgInviteCopied: '邀请链接已复制。',
  msgSaved: '请保存此号码——这是访问你账户的唯一方式。',
  msgCreateFail: '无法创建账户。请重试。',
  msgNetwork: '网络错误。API 是否可达？',
  msgNotFound: '未找到该账户。请检查号码后重试。',
  msgInvalidNumber: '这看起来不是有效的 16 位账户号码。',
  msgLookupFail: '查询失败。',
  msgPaid: '已收到付款——你的余额稍后更新。',
  msgCancelled: '结算已取消。未产生任何扣款。',
}

export default account
