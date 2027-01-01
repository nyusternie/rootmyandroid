// src/i18n/zh/common.ts — 中文（简体）chrome 词典。契约与术语表见 en/common.ts
// （品牌名、产品名、套餐名、第三方名称、命令/路径与价格一律不翻译）。
import type en from '../en/common'

const common: typeof en = {
  metaDescription:
    'Root My Android — 在浏览器中扫描你的 Android 设备，获取 root / 升级方案。无需邮箱，无需密码。简单的有期限升级。',
  navGuides: '指南',
  navRoms: 'ROM',
  navGurus: 'Gurus',
  navPricing: '价格',
  modalDismiss: '知道了',
  modalWarn: '请注意',
  modalOk: '已确认',
  navScan: '立即扫描',
  navAccount: '我的账户',
  langLabel: '语言',
  footerTagline: '扫描你的 Android 设备，获取 root / 升级方案。无需邮箱，无需密码。',
  navExplore: '探索',
  footerAbout: '关于我们',
  themeLight: '浅色',
  themeDark: '深色',
  themeSystem: '跟随系统',
  footerProduct: '产品',
  footerResources: '资源',
  footerModels: '模型',
  footerLegal: '法律信息',
  footerAccount: '我的账户',
  footerScan: '扫描',
  footerGuides: '指南',
  footerCommandGuard: 'CommandGuard',
  footerMasterKey: 'Master Key',
  footerWhy: '为什么要 root？',
  footerRoms: 'ROM',
  footerDevices: '设备',
  footerKernels: 'Kernels',
  footerRootz: 'Rootz',
  footerGa: 'Guardian Angel',
  footerGurus: 'Gurus',
  footerPricing: '价格',
  footerHarness: 'Harness',
  footerParents: '致家长',
  footerAgents: '致 AI Agent',
  footerMcp: 'MCP',
  footerTerms: '服务条款',
  footerPrivacy: '隐私政策',
  footerRefunds: '退款政策',
  // Keep Android Open 活动横幅（事实核验来源见 en/common.ts）。
  bannerText:
    'Google 将要求所有安装在认证 Android 设备上的应用必须来自经 Google 验证的开发者——全球推广自 2027 年开始。你的手机即将不再完全属于你。',
  bannerDismiss: '关闭横幅',
  bannerCountdown:
    '距离应用封锁还有 <strong>{n}</strong> 天——全球推广自 2027 年开始。你的手机即将不再完全属于你。',
  bannerPostDeadline: '应用封锁推广已经开始——让 Android 保持开放。',
  // The plans-vs-GURU plain-English box (owner ruling 2026-12-26,
  // verbatim): plans lead, GURU is the secondary purchase — the
  // two-currency system legible in one read.
  plansBox: '套餐买的是工具时间。GURU 买的是 AI 思考。两者皆预付，都不续费。',

  // The "Shipped in the open" trust strip (owner ruling 2026-12-26, the
  // marketing review): the four VERIFIABLE trust facts at every money
  // moment — facts only; testimonials are never quoted without a source.
  trustStripTitle: '全程公开透明',
  trustOpen: '开源',
  trustOpenSub: '完整应用与本站——代码公开在 GitHub',
  trustFdroid: '收录于 F-Droid',
  trustFdroidSub: 'F-Droid 仓库中可验证、可复现的构建',
  trustNoTrack: '无第三方追踪',
  trustNoTrackSub: '仅第一方数据、需明确同意——默认绝不偷偷回传',
  trustRefund: '14 天退款保障',
  trustRefundSub: 'PayPal 购买套餐——全额退还，无需理由',

}

export default common
