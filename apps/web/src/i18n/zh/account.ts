// src/i18n/zh/account.ts — 中文（简体）账户页词典。契约见
// en/account.ts。账户号码格式、兑换码格式与产品名（Root My Android、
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
  timeNoteA: 'Guardian Angel 与 Rootz Pro 是预付费订阅：随时加时间——不自动续费，不保存银行卡。参见',
  timeLinkPricing: '定价',
  timeNoteB: '了解当前产品。本页的直接结算即将上线。',
  redeemH2: '兑换码',
  redeemNote: '有兑换码？在此输入，即可把套餐时间充入上面的账户号码。',
  redeemPlaceholder: 'XXXX-XXXX-XXXX-XXXX',
  redeemBtn: '兑换',
  auditH2: '设备审计',
  auditNote: '实时扫描任意设备——查看 Android 设备上哪些应用真正受备份保护，哪些离丢失只差一部手机。',
  auditBtn: '打开设备审计',
  msgSaved: '请保存此号码——这是访问你账户的唯一方式。',
  msgCreateFail: '无法创建账户。请重试。',
  msgNetwork: '网络错误。API 是否可达？',
  msgNotFound: '未找到该账户。请检查号码后重试。',
  msgInvalidNumber: '这看起来不是有效的 16 位账户号码。',
  msgLookupFail: '查询失败。',
  msgRedeemed: '兑换成功——套餐时间已加入你的账户。',
  msgAlreadyRedeemed: '该兑换码已被使用。',
  msgCodeInvalid: '兑换码无效。请检查后重试。',
  msgInvalidCode: '这看起来不是有效的兑换码。',
  msgRedeemFail: '兑换失败。',
  msgPaid: '已收到付款——你的余额稍后更新。',
  msgCancelled: '结算已取消。未产生任何扣款。',
}

export default account
