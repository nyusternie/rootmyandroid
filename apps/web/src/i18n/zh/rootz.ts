// src/i18n/zh/rootz.ts — 中文（简体）Rootz 产品页词典。契约与术语表见
// en/rootz.ts。产品/套餐名称、吉祥物名（Colonel Soo）、状态标签
//（LIVE / LABS / PLANNED）、技术术语（ADB、MCP、TEE、StrongBox、
// Keystore、VNC、RDP、BYOK）与价格不翻译。
import type en from '../en/rootz'

const rootz: typeof en = {
  metaTitle: 'Rootz — the Android AI Harness',
  metaDescription:
    'Rootz 首先是 the Android AI Harness（开放模型、设备端 AI），也是为你 Android 设备打造的高级用户工具箱：性能分析、自动化、防火墙、日志、文件和真正的终端——免费，PRO 专业工具 $15.00/年。客户端加密。',
  schemaDescription:
    'the Android AI Harness（开放模型、设备端 AI）与 Android 高级用户工具箱：性能分析、自动化、防火墙、日志、文件和真正的终端——免费，PRO 专业工具。客户端加密。',
  heroH1Before: 'Rootz —— 你的 Android，',
  heroH1Highlight: '由你掌控',
  heroH1After: '。',
  heroLede:
    'Rootz 首先是 Android AI Harness——开源模型、端侧 AI——也是你自己设备上的高级用户工具箱。原生 Android 决定你能看到什么：Rootz 让你看见——哪个应用在联网、今天是什么耗光了电量、日志想告诉你什么——并把控制权还给你：分析、自动化、防火墙，掌控你自己的手机。',
  heroDownload: '下载 Rootz',
  heroPlans: '查看套餐与定价',
  heroImgAlt:
    'Colonel Soo 插画——Rootz PRO 睿智的绿色 Android 机器人，蓄须披袍，手持 SU 法杖，站在发光的终端窗口前——Rootz PRO 专业工具',
  videoH2: '观看影片',
  videoP:
    '90 秒真实录屏：守护进程、配对、网页终端，以及让设备持有者始终掌权的守卫。',
  videoFallback: '你的浏览器不支持视频标签。',
  labelsH2: '如何阅读本页的标签',
  labelsPIntro: '本页每项 AI 能力都带有发布状态标签。',
  labelsLive: 'LIVE',
  labelsLiveMeans: ' 表示现已可用并受支持。',
  labelsLabs: 'LABS',
  labelsLabsMeans: ' 表示面向测试设备的自愿试用实验性功能。',
  labelsPlanned: 'PLANNED',
  labelsPlannedMeans: ' 表示正在开发中——尚不可用，也不属于任何当前购买承诺。标注为 LABS 或 PLANNED 的功能都不是你今天能买到的。',
  freeH2: '免费工具箱',
  freeP:
    '免费版就是完整的一箱工具——九件工具解决你自己设备上真实的烦扰，无需账户：',
  freeTools: [
    '系统分析器——看清你的手机到底在做什么',
    '任务管理与自动化——拦住后台吃资源的应用，把重复操作脚本化',
    'Logcat 阅读器——读懂你的手机想告诉你什么',
    '防火墙管理——决定哪些应用可以联网',
    '电池监控——揪出耗电的应用',
    '终端编辑器——在你自己的设备上拥有真正的 Shell',
    '文件管理器——找出厂商应用藏起来的东西',
    'APK 安装器——安装你自己选择的东西',
    '按键映射——让按键听你的'
  ],

  proH2: 'Rootz PRO —— $15.00 / 365 天',
  proPBefore: 'Pro 解锁专业工具：',
  proPStrong: '日志分析 + 自带 AI 提供商',
  proPMid:
    ' 现已提供，压缩包管理器、VNC、RDP 等将在就绪后陆续推出。它是独立的 1 年期限，可与任何 Guardian Angel 套餐组合——也可单独使用。与这里所有套餐一样，它是有期限的升级：随时加时——不自动续费、不保存银行卡。功能包正在最终确定中——以我们',
  proPLink: '定价页面',
  proPEnd: '上的阵容为当前方案。',
  aiH2: 'Rootz AI —— 基于证据的助手',
  aiP1: 'Rootz AI harness 现已上线——包含在 Rootz LITE 或 PRO 中。它的设计围绕一个承诺固定：',
  aiPromise: 'AI 解释证据。确定性工具验证方案。任何不可逆操作都必须经你明确同意才会执行。',
  aiColonelBefore: '你的向导是 ',
  aiColonelStrong: 'Colonel Soo',
  aiColonelRest: '——我们插画中那位手持 SU 法杖的睿智老机器人。他解释证据、陪你走完方案，并执行设备连接所允许的每一步——实体操作时刻由你确认。',
  aiCards: [
    {
      h: '实时设备指导',
      p: '插上线，问一句「我的手机为什么在这样做？」——助手读取设备的真实证据，带你走向答案，全程只读，和现在的扫描一样。',
    },
    {
      h: '基于日志的诊断',
      p: '给它看一个问题；它给你看解释它的日志行——观察与猜测分开，并给出下一步安全的检查。',
    },
    {
      h: '你的智能体，你的权限',
      p: '通过 MCP 或 Root My Android 运行时连接。敏感数据和有后果的操作每一次都需要你的明确授权。',
    },
  ],

  agentsH2: '两个 agent，严格受限',
  agentCards: [
    {
      h: 'Rooting Guide Agent',
      lis: [
        '读取已批准的设备证据。',
        '解释确定性的 root 方案。',
        '指出缺失的前置条件。',
        { s: '不能', t: '仅凭模型输出选择 boot 镜像或分区。' },
        { s: '不能', t: '执行任意 shell 命令。' },
      ],
    },
    {
      h: 'Rootz Diagnostic Agent',
      lis: [
        '读取已授权的日志包。',
        '产出与证据关联的发现。',
        '建议额外的只读探针。',
        '展示不确定性与备选解释。',
        '在会话的费用与工具调用上限处停止。',
      ],
    },
  ],
  agentsNote:
    '两个 agent 都绝不用模型猜测填补证据空缺：未知值保持未知，不支持的设备会得到诚实的"不支持"——绝不会是编造的方案。',
  capH2: '能力状态',
  capCaption: 'Rootz AI 能力、发布状态、数据去向，以及谁说了算。',
  capHeaders: ['能力', '状态', '数据去向', '你的权限'],
  capRows: [
    { name: '本地 ADB 设备扫描', status: 'LIVE', dest: '默认仅在浏览器', authority: '实体设备与 ADB 授权' },
    { name: 'AI 扫描解释', status: 'PLANNED', dest: '指名的推理提供商', authority: '单独的数据载荷同意' },
    { name: '实时只读 agent 会话', status: 'PLANNED', dest: '本地设备桥接加已批准证据', authority: '你可随时停止' },
    { name: '硬件支持的 agent 身份', status: 'LABS（发布后）', dest: '仅证明元数据', authority: '需要设备符合条件' },
    { name: '改变状态的 root 操作', status: 'LABS / 未来', dest: '本地操作代理', authority: '逐项操作批准' },
  ],
  secH2: '安全模型，用大白话讲',
  secLis: [
    { s: '模型负责提议；它无权批准。', t: '' },
    '设备输出和日志文本一律视为不可信数据，而不是指令。',
    '确定性的策略服务校验每一次工具调用。',
    '本地设备代理掌管 USB 与设备执行。',
    '破坏性操作需要单独的授权对象和本地确认——单次使用、短时有效，且精确：工件、目标、分区、槽位以及数据丢失后果都逐条写明。',
    '不存在带通用"运行"按钮的 LLM 生成 shell 命令，写操作在超时或断连后也绝不自动重试。',
    'agent 会话可以随时停止和撤销。',
    'bootloader 解锁和抹除数据的步骤始终是明确的、需要物理操作、由厂商引导的动作——绝不是 agent 的静默操作。"帮我全部搞定"之类的请求不能绕过这些步骤。',
  ],
  encH2: '客户端加密，源于设计',
  encP1Strong: '离开设备的一切数据都先在设备上完成加密。',
  encP1Rest:
    ' 日志、报告，以及任何同步到你账户的 Rootz 数据，都在上传前完成加密，密钥由你持有，我们绝不持有——我们无法解密你的数据，也无法找回丢失的密钥。没有邮箱、没有密码，也没有任何与之关联的个人档案：你的账户是一个随机 16 位数字。',
  encP2Before: '免费的',
  encP2Link: '浏览器扫描',
  encP2Rest: '更进一步：它 100% 在你的电脑上运行，除非你明确保存报告，否则绝不上传任何数据。',
  encP3:
    '密封数据的唯一例外是你亲自批准的 AI 数据载荷：任何云端 AI 功能在发送数据前，你都会预览确切的字段与附件、看到脱敏处理、确认提供商与模型，并给予明确同意——逐次载荷，每次如此。没有你的批准，任何可读数据都不会离开你的设备。',
  hwH2: '硬件支持的安全，如实标注',
  hwP1: '你在这里绝不会看到笼统的"TEE 保护"徽章。每种实现都会得到准确描述它的标签：',
  hwLis: [
    { t: '浏览器会话 → ', s: '标准远程 AI 会话' },
    { t: 'Android 应用沙箱 → ', s: '设备端 agent 运行时' },
    { t: '硬件支持的 Keystore 密钥 → ', s: '设备绑定的加密身份' },
    { t: '已验证的密钥证明 → ', s: '硬件支持的设备/密钥证明（已验证）' },
    { t: 'StrongBox（如可用）→ ', s: 'StrongBox 支持的密钥' },
  ],
  hwNote:
    '硬件支持的身份有助于保护密钥并验证选定的设备属性。云端推理仍由指名的提供商执行，不会在 Android TEE 内运行。而且由于已 root 和已解锁的设备可能无法通过 verified-boot 或证明要求，Rootz 将提供受支持的低保障模式——清楚标注，绝不悄悄重新标注为已证明。',
  billH2: 'AI 用量与计费',
  billP1:
    '四件事永远不会混为一谈：你的 Rootz PRO 升级时长、包含的 AI 用量额度、额外的预付费推理用量，以及你直接支付给自己提供商的 BYOK 用量。首次扣费前，你会看到功能与任务、提供商与模型等级、预计最高扣费、会话支出上限，以及你剩余的包含额度。使用中你会看到当前费用和剩余预算；会话在硬性上限处干净地停止。',
  billPanelStrong: '本地工具免费。云端 AI 使用你包含的额度或预付费 AI 用量。不自动超支。',
  billPanelRest: ' 无透支、不自动充值，你的使用历史也绝不包含消息或提示词内容。',
  faqH2: '常见问题',
  faqs: [
    {
      q: 'Rootz 是什么？',
      a: 'Rootz 首先是 the Android AI Harness（开放模型、设备端 AI），也是我们为你自己的 Android 设备打造的高级用户工具箱。免费版包含系统性能分析器、任务管理器与自动化、logcat 阅读器、防火墙管理器、电池监控器、终端编辑器、文件浏览器与管理器、APK 安装器和按键映射器。Rootz PRO 增加专业工具——日志分析、自带 AI 提供商、压缩包管理器、VNC、RDP 等——AI harness 包含在 Rootz LITE 和 Rootz PRO 中。',
    },
    {
      q: 'Rootz PRO 包含什么？',
      a: 'Rootz PRO 是 $15.00 / 365 天的有期限升级：日志分析、自带 AI 提供商和 AI harness 现已提供，压缩包管理器、VNC 和 RDP 将在就绪后陆续推出。它是独立的 1 年期限，可与任何 Guardian Angel 套餐组合——也可单独使用。',
    },
    {
      q: 'Rootz 使用 AI 吗？',
      a: 'Rootz 核心是确定性的：扫描、检测规则和方案都是代码，不是模型输出。AI 助手——对你的扫描报告的解释和日志诊断——正在开发中，并且永远自愿开启：你预览将要发送的确切数据、选择提供商，并在任何数据离开设备前批准。AI 提出解释；它绝不授权或执行更改。',
    },
    {
      q: 'AI agent 能帮我 root 手机吗？',
      a: '不能。仅靠 ADB shell 访问无法 root 原厂量产设备，而且我们的浏览器扫描器刻意没有 fastboot 或刷机路径。AI 指导是只读的；解锁 bootloader 和刷机始终是明确的、需要物理操作、由厂商引导的动作，由你亲自执行并批准。',
    },
    {
      q: '我的数据私密吗？',
      a: '是的。Rootz 同步的任何数据都在上传前于你的设备上完成加密，密钥由你持有，我们绝不持有——我们无法解密你的数据。浏览器扫描更进一步：它完全在你的电脑上运行，除非你明确将报告保存到你的账户号码，否则绝不上传任何数据。',
    },
    {
      q: 'AI 用量将如何计费？',
      a: '本地工具免费。云端 AI 将使用包含的额度或预付费 AI 用量，并在首次扣费前显示提供商、模型等级、预计最高扣费和硬性会话上限——绝不自动超支，也绝不自动充值。',
    },
  ],
  faqDownload: '下载 Rootz',
  faqScan: '扫描你的设备——免费',
}

export default rootz
