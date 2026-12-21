// src/i18n/zh/pricing.ts — 中文（简体）价格页词典。契约与术语表见
// en/pricing.ts：产品与套餐名（Guardian Angel LITE / PRO、Rootz LITE / PRO）
// 及价格（$5.00/$15.00/$30.00/$2.00，USD）一律不翻译。
// 2026-12-21 owner 裁定：Rootz LITE 调价为 $2.00（修订 r.41 目录）；金额一律
// 两位小数；套餐名全大写（LITE/PRO）；Rootz 首先呈现为 the Android AI
// Harness（开放模型、设备端 AI）。
// 2026-12-19 r.41 目录切换（api 已上线）：Guardian Angel Pro 现为 $30/365 天。
// 2026-12-19 全面改版（r.24/r.30）：四卡一排，Rootz 在前，各产品内 Lite→Pro；
// r.25 词汇整改：“订阅/订阅按钮”禁用——这些是“有期限的升级”，按钮为“升级”。
import type en from '../en/pricing'

const pricing: typeof en = {
  metaTitle: '定价',
  metaDescription:
    'Guardian Angel 监控（LITE $5.00/月，PRO $30.00/年）与 Rootz — the Android AI Harness（LITE $2.00/月，PRO $15.00/年）。有期限的升级——无邮箱、无密码、不自动续费。',
  h1Before: '两款产品。',
  h1Highlight: '有期限的升级。',
  lede:
    'Guardian Angel 以月度与年度监控期限守护你的设备。Rootz — the Android AI Harness（开放模型、设备端 AI）以月度 LITE 与年度 PRO 期限解锁专业工具。两者运行在同一个隐私优先的账户上——无邮箱、无密码，只有你的账户号码。随时升级加时——不自动续费、不保存银行卡。',
  freeH2Name: '免费版',
  freeH2PriceSuffix: ' 永久',
  freeText:
    '浏览器设备扫描（只读 ADB）、bootloader 与解锁检测、root 方法选择，以及完整的指南库——无需账户。',
  freeCta: '免费开始',
  guardianTiers: [
    {
      badge: '/img/badge-guardian-lite.webp',
      alt: 'Guardian Angel LITE —— 盾牌与一道光环',
      name: 'Guardian Angel',
      level: 'LITE',
      price: '$5.00',
      per: '月',
      features: [
        '读取已安装的应用',
        '读取消息',
        '72 小时加密云端备份（5 GB）',
        '最多覆盖 2 台设备',
        '30 天期限——随时加时',
      ],
      ctaLabel: '升级',
      tag: null,
      featured: false,
    },
    {
      badge: '/img/badge-guardian-pro.webp',
      alt: 'Guardian Angel PRO —— 盾牌与两道光环',
      name: 'Guardian Angel PRO',
      level: 'PRO',
      price: '$30.00',
      per: '年',
      features: [
        '包含 Guardian Angel LITE 全部功能',
        '读取通话记录',
        '查看照片与媒体',
        '查看相机与视频',
        '永久加密云端备份（5 GB）',
        '365 天期限——随时加时',
        '随时在 LITE 与 PRO 之间切换',
      ],
      ctaLabel: '升级',
      tag: '推荐',
      featured: true,
    },
  ],
  rootzTiers: [
    {
      badge: '/img/brand/colonel-su-staff.webp',
      alt: 'Colonel Su —— 智慧的老年安卓机器人，手持带有 SU 徽记的法杖',
      name: 'Rootz — the Android AI Harness',
      level: 'LITE',
      price: '$2.00',
      per: '月',
      features: [
        '计量式日志分析',
        'Root 健康检查',
        '设备端 AI——Harness（已含，绝不动用 GURU）',
        '30 天期限——随时加时',
      ],
      ctaLabel: '升级',
      tag: null,
      featured: false,
    },
    {
      badge: '/img/brand/colonel-su-staff.webp',
      alt: 'Colonel Su —— 智慧的老年安卓机器人，手持带有 SU 徽记的法杖',
      name: 'Rootz — the Android AI Harness',
      level: 'PRO',
      price: '$15.00',
      per: '年',
      features: [
        '日志分析',
        '设备端 AI——Harness（已含，绝不动用 GURU）',
        '独立的 1 年期限',
        '可与任何 Guardian Angel 套餐组合——也可独立使用',
      ],
      ctaLabel: '升级',
      tag: null,
      featured: false,
    },
  ],
  offerSuffix: '一次性、有期限的升级——不自动续费，不保存银行卡。',
  footnote:
    '所有升级均有期限：随时加时——不自动续费、不保存银行卡。Guardian Angel 用户可随时在 LITE 与 PRO 之间切换；Rootz PRO 为 1 年期限，无论有无 Guardian Angel 套餐均可使用。套餐的银行卡结算在账户页面通过 PayPal 进行。GURU 仅用于推理：1.00 GURU = $1.00，按次用于 Guru，绝不用于套餐时间。功能包正在最终确定中——以上阵容为当前方案。',
}

export default pricing
