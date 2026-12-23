// src/i18n/zh/rewards.ts — /rewards 简体中文词典（键位与英文版 1:1）。
import type { Rewards } from '../en/rewards'

export const rewards: Rewards = {
  title: '推荐奖励',
  description: '查看你的邀请码、推荐奖励，以及每一位好友的里程碑如何计入你的 GURU 能量。',
  h2: '跟踪你的推荐奖励',
  accountLine: '你的奖励跟随你在账户页登录的账号。',
  noAccountPre: '还没有账号——请先在账户页创建或查询。',
  noAccountLink: '前往账户页',
  codeLabel: '你的邀请码',
  earnedLabel: '已获得的推荐奖励：',
  earnedUnit: 'GURU',
  noCode: '该账号尚未生成邀请码。',
  copyBtn: '复制邀请链接',
  msgClipboard: '剪贴板不可用——链接已显示在下方。',
  msgCopied: '邀请链接已复制。',
  msgNotFound: '账号不存在。请核对后重试。',
  msgLookupFail: '查询失败。',
  msgNetwork: '网络错误。API 是否可达？',
  historyH2: '你的推荐',
  historyNote: '绑定了你邀请码的好友——以及为他们计入奖励的里程碑。',
  historyPending: '按好友跟踪即将上线——上方的累计奖励是实时数据。',
  historyEmpty: '还没有推荐记录——把你的邀请链接分享出去吧。',
  mScan: '首次扫描',
  mMonthly: '月度套餐',
  mGuardianPro: 'Guardian Pro 套餐',
  mRootzPro: 'Rootz Pro 套餐',
  mRootzLite: 'Rootz Lite 套餐',
  mPending: '积分待发放',
  boundLabel: '绑定于',
  howH2: '运作方式',
  howItems: [
    '分享你的邀请链接——好友将其绑定到自己的账号。每个账号终身限绑一次。',
    '他们的里程碑完成时（首次扫描、套餐升级），推荐奖励同时计入双方的账号。',
    '奖励计入你的 GURU 能量——即驱动常驻 Guru 的同一能量。',
  ],
}

export default rewards
