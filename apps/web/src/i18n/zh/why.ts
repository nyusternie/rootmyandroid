// src/i18n/zh/why.ts — 中文（简体）词典：/why（解决方案图库）与 /why/<slug> 详情页。契约与术语表见 en/why.ts。
import type en from '../en/why'

const why: typeof en = {
  metaTitle: '为什么要 Root 你的 Android？真正的好处，如实说明',
  metaDescription:
    '给 Android 手机或平板获取 root 权限的好处：彻底卸载预装软件、系统级拦截广告、控制哪些应用可以联网、完整备份、安装自定义 ROM，并让设备在厂商停止更新后多年保持较新的 Android 版本。',
  h1Before: '为什么要 Root 你的 Android？',
  h1Highlight: '好处！',
  h1After: '',
  lede:
    '你的手机出厂时就带着你从未同意的限制：无法卸载的应用、无处不在的广告、跳过重要内容的备份，以及硬件仍然完好时就被终止的更新。Root 权限可以移除这些限制——下面就是你真正能获得的东西。',
  ctaScan: '扫描您的设备 — 免费！',
  ctaWhy: '为什么 Root？— 了解好处！',
  heroAlt:
    '现代绿色 Android 机器人站在发光的智能手机上高举金色钥匙，周围的挂锁纷纷打开、应用方块升起——用 root 权限释放手机的无限潜能',
  galleryH2: '解决方案图库',
  galleryP: 'Root 权限解锁的十五项能力——点击任意卡片，查看它的作用以及我们如何实现它。',
  solutions: [
    {
      slug: 'ai-harness',
      title: 'AI Harness',
      problem: '你想要手机上的真实 AI 能力——又不想让提问离开设备。',
      solution: 'Rootz harness 在手机本地运行开放模型 AI——包含在 Rootz LITE 或 PRO 中。',
      blurb:
        'Rootz 以 Android AI Harness 的形态呈现——开放模型、端侧 AI。你说的话、问的问题都不会离开你的设备。',
      body:
        'Rootz harness 在手机本地运行真正的 AI 能力。它包含在 Rootz LITE 或 PRO 中——harness 没有免费层。免费层是 Rootz 工具箱。',
      points: ['手机上的开放模型 AI', '任何内容都不离开你的设备', '包含在 Rootz LITE 或 PRO 中'],
    },
    {
      slug: 'de-googled-os',
      title: '去谷歌化系统',
      problem: '原生 Android 自带 Google 服务。',
      solution: '用 GrapheneOS 这样的去谷歌化社区系统替换整个系统。',
      blurb: '用 GrapheneOS 这样的去谷歌化社区系统替换整个操作系统。',
      body:
        '去谷歌化 ROM 用社区构建的系统替换厂商系统，移除 Google 服务。阅读我们的 GrapheneOS 指南并浏览 ROM 目录，为你的设备找到合适的版本。',
      points: ['不含 Google 服务的社区系统', 'GrapheneOS 与 LineageOS 版本', '在 ROM 目录中为你的设备查找'],
    },
    {
      slug: 'parental-controls',
      title: '家长管控',
      problem: '照看孩子的手机，不应该意味着监视一切。',
      solution: 'Guardian Angel 是隐私优先的家长设备管理——客户端加密，提供 LITE 与 PRO 套餐。',
      blurb:
        'Guardian Angel 是面向家庭的家长设备管理——使用统计、广告拦截以及消息/通话记录监控，客户端加密。',
      body:
        '在你孩子的设备上安装并配置 Guardian Angel；它会向你的私人账户回报。LITE（$5.00 / 30 天，2 台设备）和 PRO（$30.00 / 365 天，5 台设备）增加消息、应用、通话记录和媒体可见性。',
      points: ['客户端加密', 'LITE 覆盖 2 台设备，PRO 覆盖 5 台', 'AI 活动摘要正在开发中'],
    },
    {
      slug: 'custom-roms',
      title: '自定义 ROM',
      problem: '厂商在硬件仍然完好的时候就停止推送更新。',
      solution: '像 LineageOS 这样的自定义 ROM 替换系统——更干净的版本，或让被放弃的手机用上更新的 Android。',
      blurb:
        '用 LineageOS 这样的社区系统替换整个操作系统——更干净的系统，或完全去谷歌化的系统。浏览我们的 ROM 目录。',
      body:
        '自定义 ROM 替换厂商出厂的系统——更干净的版本，或让被厂商放弃的手机用上更新的 Android。我们的 ROM 板块列出了经过审核、针对具体机型的版本及其官方来源。',
      points: ['LineageOS 与社区版本', '让被放弃的手机用上更新的 Android', '经过审核的机型专用版本及官方来源'],
    },
    {
      slug: 'remove-bloatware',
      title: '移除预装软件',
      problem: '原生 Android 只允许“停用”预装应用——它们仍留在设备上占用存储空间。',
      solution: 'Root 权限可以真正卸载它们，把空间还给你。',
      blurb:
        '原生 Android 只允许你“停用”预装应用——它们仍留在设备上占用存储空间。有了 root，你可以真正卸载它们，把空间拿回来。',
      body:
        '那些你从未要求的预装应用会占用存储空间和后台资源。Root 权限让你彻底卸载它们，而不是把它们藏起来——我们的应用管理器会列出每个应用及其真实大小，让你看清哪些值得移除。',
      points: ['彻底卸载预装应用，而不是停用', '回收存储空间与后台资源', '在应用管理器中查看应用真实大小'],
    },
    {
      slug: 'maintained-kernels',
      title: '持续维护的内核',
      problem: '生命周期结束的手机两次失去安全修复：先是厂商放弃，然后上游内核分支也停止维护。',
      solution: '我们亲自构建并发布持续维护的内核——内置 KernelSU root、品牌开机动画、免费下载和真实哈希值。',
      blurb:
        '生命周期结束的手机两次失去安全修复：先是厂商放弃，然后上游内核分支也停止维护。Root 打开了通往持续维护的自定义内核之路。',
      body:
        'Pixel 5 的最后一个内核发布于 2023 年 11 月，Linux 4.19 的最后一个补丁于 2024 年 12 月发布。我们亲自构建并发布持续维护的内核——内置 KernelSU root、品牌开机动画、免费下载和真实哈希值。',
      points: ['为被遗弃手机提供持续维护的内核', '内置 KernelSU root', '免费下载，提供真实哈希值'],
    },
    {
      slug: 'block-ads-everywhere',
      title: '处处拦截广告',
      problem: '广告和追踪器出现在每个应用和每个浏览器里——原生 Android 没有系统级开关。',
      solution: 'Root 在 hosts 文件层面拦截广告和追踪器——一份列表覆盖每个应用和每个浏览器。',
      blurb:
        'Root 可以在 hosts 文件层面拦截广告和追踪器：一份拦截列表覆盖设备上的每个应用和每个浏览器，而不只是某个浏览器标签页。',
      body:
        'hosts 文件拦截列表在整个设备上生效——每个应用、每个浏览器。原生 Android 没有系统级的开关；root 有。没有 root 时，我们免费的 Guardian Angel 套餐中的 DNS 广告拦截器可以在应用和浏览器中拦截广告。',
      points: ['在 hosts 文件层面系统级拦截', '覆盖每个应用和每个浏览器', '无 root 的部分替代：Guardian Angel DNS 广告拦截器'],
    },
    {
      slug: 'app-firewall',
      title: '应用防火墙',
      problem: '逐个应用的防火墙控制超出了原生设置的能力。',
      solution: 'Root 防火墙逐个应用决定谁能访问互联网——全部网络、仅 Wi-Fi 或仅移动网络。',
      blurb:
        'Root 防火墙让你逐个应用决定谁可以访问互联网——远超原生设置里任何权限控制的掌控力。',
      body:
        '精确决定哪些应用可以访问互联网。Rootz 防火墙管理器按网络拦截应用——全部网络、仅 Wi-Fi 或仅移动网络——它是 Rootz 免费工具箱的一部分。',
      points: ['逐个应用控制联网', '按网络规则：全部、Wi-Fi、移动网络', 'Rootz 免费工具箱中的防火墙管理器'],
    },
    {
      slug: 'disk-cleanup',
      title: '磁盘清理',
      problem: '缓存越积越多、吃掉存储空间——而清理绝不能触碰你的数据。',
      solution: '磁盘清理从缓存释放空间，严格停留在缓存一侧——你的应用数据绝不会被触碰。',
      blurb:
        '清理缓存、释放存储空间——严格停留在缓存/数据分界的缓存一侧，绝不触碰你的数据。',
      body:
        '磁盘清理通过清除缓存来释放空间，严格停留在缓存/数据分界的缓存一侧。你的应用数据绝不会被触碰——绝不使用 pm clear。',
      points: ['从缓存释放空间', '绝不清理应用数据', '内置于主应用'],
    },
    {
      slug: 'complete-backups',
      title: '完整备份',
      problem: '原生备份会跳过应用数据。',
      solution: 'Root 备份包含应用数据——上传前用 AES-256-GCM 加密，密钥保存在 Android Keystore。',
      blurb:
        '原生备份会跳过应用数据。Root 备份包含它——你的设置、存档和登录状态都会原样恢复。',
      body:
        'Root 备份包含应用数据，而不只是部分云端备份。我们的应用上传的备份使用 AES-256-GCM 加密，密钥保存在 Android Keystore 中。',
      points: ['备份包含应用数据', '上传前用 AES-256-GCM 加密', '密钥保存在 Android Keystore'],
    },
    {
      slug: 'deep-customization',
      title: '深度定制',
      problem: '系统级主题、自定义内核和自动化，都是原生 Android 拒绝运行的东西。',
      solution: 'Root 打开深度定制——由 Magisk、KernelSU 或 APatch 管理 root 权限本身。',
      blurb:
        '系统级主题、自定义内核，以及原生 Android 拒绝运行的自动化——厂商从未提供的功能，由 Magisk 等工具驱动。',
      body:
        '系统级主题、自定义内核，以及原生 Android 拒绝运行的自动化。Magisk、KernelSU 和 APatch 等 root 管理器管理 root 权限本身，我们的内核则带来厂商从未提供的功能。',
      points: ['系统级主题', '自定义内核与自动化', '由 Magisk、KernelSU 或 APatch 管理 root'],
    },
    {
      slug: 'tracker-scanner',
      title: '追踪器扫描器',
      problem: '在决定保留一个应用之前，你无法知道它带了哪些追踪器。',
      solution: '追踪器扫描器将应用内嵌的追踪器签名与 Exodus 镜像匹配，与 Exodus 保持一致。',
      blurb: '看看谁在向你上报——追踪器扫描器显示应用内嵌的追踪器，与 Exodus 保持一致。',
      body:
        '追踪器扫描器将应用内嵌的追踪器签名与 Exodus 镜像进行匹配，并依据 AGPL 向 Exodus 署名。结果让你在决定保留一个应用之前，先知道它带了哪些追踪器。',
      points: ['扫描应用内嵌的追踪器', '与 Exodus 一致的匹配', '向 Exodus 署名（AGPL）'],
    },
    {
      slug: 'privacy-lockdown',
      title: '隐私锁定',
      problem: '隐私控制分散各处，需要时很难找到。',
      solution: '隐私锁定把设备隐私控制带入主应用——root 与非 root 层级均可用，并可通过受审批保护的 relay 访问。',
      blurb: '用隐私锁定掌控手机的隐私设置——内置于主应用中。',
      body:
        '隐私锁定把设备隐私控制带入主应用，root 与非 root 层级均可用。Rootzd 守护进程通过受审批保护的 relay 提供 privacy status 和 set。',
      points: ['内置于主应用的隐私控制', 'root 与非 root 层级均可用', '可通过 relay 访问，受审批保护'],
    },
    {
      slug: 'secure-device-sync',
      title: '安全设备同步',
      problem: '每个远程客户端都是通往你手机的一扇门。',
      solution: '安全设备同步在没有设备端批准时 fail-closed 每一条桥接——已知客户端存储在设备本地，kill switch 立即撤销。',
      blurb: '将浏览器和设备客户端连接到你的手机——每个新客户端都需要你在设备上批准。',
      body:
        '节点会在没有设备端批准的情况下 fail-closed 每一条桥接。已知客户端列表存储在设备本地，Forget-all 加上 kill switch 可立即撤销访问。注册受 Rootz 套餐限制。',
      points: ['每个新客户端都需要设备端批准', '设备本地的已知客户端存储', 'kill switch 立即撤销'],
    },
    {
      slug: 'root-management',
      title: 'Root 管理',
      problem: 'Root 权限是基础——它需要一个你信任的管理器。',
      solution: 'Magisk、KernelSU 和 APatch 管理 root 权限本身；我们持续维护的内核内置 KernelSU root。',
      blurb:
        'Magisk、KernelSU 和 APatch 管理 root 权限本身——其他所有解决方案的基础。',
      body:
        'Magisk、KernelSU 和 APatch 等 root 管理器管理设备上的超级用户访问。我们持续维护的内核内置 KernelSU root，root 指南会带你完成解锁与 root 的每一步。',
      points: [
        '由 Magisk、KernelSU 或 APatch 管理 root 本身',
        '持续维护的内核内置 KernelSU root',
        '其他所有解决方案的基础',
      ],
    },
  ],
  problemLabel: '用户的问题',
  solutionLabel: '我们的 RMA 解决方案',
  backToGallery: '全部解决方案',
  aliveH2: '让好手机多用好几年',
  aliveP1: '厂商在硬件仍然完全可用时就停止推送更新。像 ',
  aliveLinkLineage: 'LineageOS',
  aliveP2:
    ' 这样的自定义 ROM 能让设备在厂商停止支持后继续使用较新的 Android 版本——所以 root 不只是为了更多功能，更是为了不扔掉一台还能用的手机。我们的 ',
  aliveLinkRoms: 'ROM 板块',
  aliveP3: ' 列出了经过审核的机型专用版本及其官方来源。',
  rootedH2: '获取 root 之后你能做什么',
  rootedP1Before: 'Root 是基础；工具才是回报。',
  rootedLinkMagisk: 'Magisk',
  rootedP1Mid: ' 和 ',
  rootedLinkKernelSU: 'KernelSU',
  rootedP1Mid2: ' 管理 root 权限本身，我们自己的 ',
  rootedLinkRootz: 'Rootz',
  rootedP1After:
    ' 应用把这份力量用起来——性能分析、自动化、日志、防火墙、文件和你自己设备上的真正终端。对于家庭，',
  rootedLinkGa: 'Guardian Angel',
  rootedP1End: ' 增加了家长设备管理，所有内容在离开设备前就已加密。',
  tradeoffsH2: '如实的权衡',
  tradeoffsPBefore:
    '这么大的好处伴随着真实的后果，我们更愿意由我们来告诉你：解锁 bootloader 会恢复出厂设置，root 可能使保修失效，银行和支付应用可能拒绝运行。请先阅读完整的',
  tradeoffsLinkTerms: 'root 与解锁风险披露',
  tradeoffsP1: '以及我们的',
  tradeoffsLinkHowTo: 'root 指南',
  tradeoffsP2: '，然后让免费的',
  tradeoffsLinkScan: '扫描器',
  tradeoffsPEnd: '确认你的具体设备支持什么。',
  faqH2: '常见问题',
  faq: [
    {
      q: 'root Android 的主要好处是什么？',
      a: '完全掌控你自己的设备。Root 权限移除了厂商出厂时设下的限制：你可以卸载预装软件而不是停用它们，系统级拦截广告和追踪器，做包含应用数据的完整备份，安装自定义 ROM，并让系统定制远超原生设置。',
    },
    {
      q: 'root 会让手机变快吗？',
      a: 'Root 权限本身不会改变速度——它解锁的是能做到这一点的工具。移除预装应用会释放存储空间和后台资源，自定义内核可以调节性能和电池表现。结果因设备而异，所以我们的扫描器会先为你的具体机型生成方案。',
    },
    {
      q: '2026 年 root 还值得吗？',
      a: '值得，当你想要原生 Android 仍然拒绝给你的东西时：包含应用及其数据的完整备份、系统级广告和追踪器拦截、逐个应用的防火墙控制，以及让被厂商放弃的手机用上更新的 Android 版本。代价是银行和支付应用会通过 Play Integrity 检查 root——大多数情况可以绕过，但这是一场持续的你追我赶。',
    },
    {
      q: '没有 root 也能获得这些好处吗？',
      a: '部分可以。DNS 广告拦截器——比如我们免费 Guardian Angel 套餐里的那个——无需 root，可在应用和浏览器中拦截广告。包含应用数据的完整备份、卸载预装软件、逐应用防火墙规则和自定义 ROM 都确实需要解锁并 root 设备。',
    },
  ],
  bottomCta: '扫描你的设备 — 免费',
}

export default why
