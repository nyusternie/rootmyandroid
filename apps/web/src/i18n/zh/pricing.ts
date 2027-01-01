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
  ledeLines: [
    'Guardian Angel 守护您的设备——提供按月与按年的监控期限。',
    'Rootz —— Android AI 工具箱，开放模型、全程在设备上运行——以按月 LITE 与按年 PRO 期限解锁专业工具。',
    '两者共用同一个隐私优先的账户：无需邮箱，无需密码，只需您的账户号码。随时升级加时——不自动续费，不保存银行卡。',
  ],
  freeH2Name: '免费版',
  freeH2PriceSuffix: ' 永久',
  freeText:
    '浏览器设备扫描（只读 ADB）、bootloader 与解锁检测、root 方法选择，以及完整的指南库——无需账户。',
  freeCta: '免费开始',
  // The mobile Plans screen details mirrored on /pricing (owner
  // order 2027-01-01): the prepaid line, the guarantee wording and
  // the payment note.
  prepaidLine: '所有方案均为预付费 - 随时添加时间，无自动续费，不保存支付信息。',
  guaranteeTitle: '14 天退款保障',
  guaranteeNote: 'PayPal 购买套餐—— 全额退还，无需理由。',
  payNote: '使用 PayPal 或信用卡/借记卡支付——银行/借记卡无需 PayPal 账户。',
  guardianTiers: [
    {
      badge: 'https://media.rootmyandroid.com/img/brand/guardian-card-lite.webp',
      alt: 'Guardian Angel LITE —— 绿色机器人，一道金色光环',
      name: 'Guardian Angel LITE',
      price: '$5.00',
      per: '月',
      features: [
        '读取已安装的应用',
        '读取消息',
        '最多覆盖 2 台设备',
        '30 天期限——随时加时',
      ],
      ctaLabel: '升级到 LITE',
      tag: null,
      featured: false,
    },
    {
      badge: 'https://media.rootmyandroid.com/img/brand/guardian-card-pro.webp',
      alt: 'Guardian Angel PRO —— 绿色机器人，两道金色光环',
      name: 'Guardian Angel PRO',
      price: '$30.00',
      per: '年',
      features: [
        '包含 Guardian Angel LITE 全部功能',
        '读取通话记录',
        '查看照片与媒体',
        '查看相机与视频',
        '最多覆盖 5 台设备',
        '365 天期限——随时加时',
        '随时在 LITE 与 PRO 之间切换',
      ],
      ctaLabel: '升级到 PRO',
      tag: '推荐',
      featured: true,
    },
  ],
  rootzTiers: [
    {
      badge: 'https://media.rootmyandroid.com/img/brand/colonel-soo-staff.webp',
      alt: 'Colonel Soo —— 智慧的老年安卓机器人，手持带有 SU 徽记的法杖',
      name: 'Rootz LITE',
      price: '$2.00',
      per: '月',
      features: [
        '设备端 AI——Harness（已含，绝不动用 GURU）',
        '中继隧道 + 远程终端——端到端加密',
        '安全同步客户端——在手机上批准每个新客户端',
        '计量式日志分析——每滚动 30 天 10 次',
        'Root 健康检查',
        '加密云端备份——72 小时临时，5 GB',
        '30 天期限——随时加时',
      ],
      ctaLabel: '升级到 LITE',
      tag: null,
      featured: false,
    },
    {
      badge: 'https://media.rootmyandroid.com/img/brand/colonel-soo-staff.webp',
      alt: 'Colonel Soo —— 智慧的老年安卓机器人，手持带有 SU 徽记的法杖',
      name: 'Rootz PRO',
      price: '$15.00',
      per: '年',
      features: [
        '包含 Rootz LITE 全部功能',
        '无限量日志分析',
        '终端编辑器',
        '自带 AI 提供商',
        '加密云端备份——365 天保留，5 GB',
        '独立的 1 年期限',
        '可与任何 Guardian Angel 套餐组合——也可独立使用',
      ],
      ctaLabel: '升级到 PRO',
      tag: '推荐',
      featured: true,
    },
  ],
  offerSuffix: '一次性、有期限的升级——不自动续费，不保存银行卡。',
  footnotePoints: [
    '所有升级均有期限限制——随时加时。不自动续费，不保存银行卡。',
    'Guardian Angel 用户可随时在 LITE 与 PRO 之间切换；Rootz PRO 为一年期，可搭配任意 Guardian Angel 方案，也可单独使用。',
    '使用 PayPal 或信用卡/借记卡支付——银行/借记卡无需 PayPal 账户。',
    'GURU 仅作为推理计费单位：1.00 GURU = $1.00 USD，按次付费用于 Gurus，绝不用于方案时间。',
    '功能组合仍在最终确定中——以上为当前阵容。',
  ],
  refundKicker: '退款政策',
  refundNote: 'PayPal 购买享有我们的 14 天退款保证；加密货币支付除少数例外均为最终交易——详见',
  refundLink: '退款政策',
  faqTitle: '价格问题',
  faq: [
    {
      q: '什么功能永久免费？',
      a: '扫描——网页版和设备版——永久免费。Rooting 指南同样免费，人工支持也一直免费。',
    },
    {
      q: '套餐到期用 Rootz 完成的 rooting 会保留——只有受限制的服务会停止。备份按正常周期自动过期：Rootz LITE 每份备份保留 72 小时，Rootz PRO 保留 365 天——从备份创建时起算，与套餐状态无关。',
      a: '用 Rootz 完成的 rooting 会保留——只有受限制的服务会停止。备份方面：Rootz LITE 保留 72 小时，Rootz PRO 保留 365 天。',
    },
    {
      q: '加密货币付款的最低金额是多少？',
      a: '$1.00 是产品最低金额——支持 BTC、LTC、XRP、TON 等多种币。每种币的最低金额由支付处理方设定，并在结账时重新校验。',
    },
    {
      q: '可以用 PayPal 付款吗？',
      a: '可以——PayPal 已在 account、Rootz 和 Guardian Angel 页面上线，与加密货币付款并存。',
    },
    {
      q: 'GURU 计费是怎么运作的？',
      a: 'GURU 仅用于推理：开放式充值，任意金额，最低 1.00 GURU = $1.00 USD——没有套餐包。推理按每回合计费一次，GURU 永远不能购买套餐时长。',
    },
    {
      q: '退款政策是什么？',
      a: 'PayPal 购买享有我们的 14 天退款保证——全额退款，无需理由，每次购买限一次。加密货币付款为最终交易，仅有极少数例外情况；GURU energy 不可退款。完整政策见我们的退款政策页面。',
    },
    {
      q: '有折扣吗？',
      a: '没有。价格就是所见的价格。',
    },
  ],
}

export default pricing
