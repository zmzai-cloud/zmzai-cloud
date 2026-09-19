/**
 * zmzai.cloud 产品矩阵 — 书写系列命名（BRAND.md §6.5，2026-08-30 定案）。
 * 一页纸从写到印到装订到落款：Quill 执笔、Margin 页边、Plate 印版、
 * Index 目录、Tome 卷帙、Colophon 落款。域名用全词子域（旧单字母 308 跳转）。
 */

export type ProductStatus = "live" | "building" | "planned";

export interface ProductLine {
  /** Stable identifier; letters are presentation-only and may repeat. */
  id: string;
  /** 展示用首字母（产品名首字母，非索引体系） */
  letter: string;
  /** 中文注记（两字，展示于字母旁） */
  hanzi: string;
  /** 对外产品名（书写系列） */
  name: string;
  /** 一句话 */
  tagline: string;
  /** 详细描述 */
  description: string;
  status: ProductStatus;
  href: string;
  supportsReturnUrl: boolean;
  /** 项目级强调色（design.md ## Variants），仅 sub-project 覆盖 */
  accent?: string;
}

export const allProducts: ProductLine[] = [
  {
    id: "hub",
    letter: "F",
    hanzi: "枢纽",
    name: "Folio",
    tagline: "zmzai.cloud 门户与产品索引",
    description:
      "你正在看的这个枢纽站：品牌首页 + 产品索引 + 工作区，所有子产品的统一入口。对开本——一页摊开整个产品系统。",
    status: "live",
    href: "https://zmzai.cloud",
    supportsReturnUrl: false,
  },
  {
    id: "agent",
    letter: "Q",
    hanzi: "执笔",
    name: "Quill",
    tagline: "从一句目标开始完成真实任务",
    description:
      "Chat-first 通用智能体：从对话开始，持续执行、审批、恢复，交付可预览或下载的成果。执笔者——替你落笔的那一支。",
    status: "live",
    href: "https://agent.zmzai.cloud",
    supportsReturnUrl: false,
  },
  {
    id: "relay",
    letter: "M",
    hanzi: "中继",
    name: "Margin",
    tagline: "OpenAI 兼容的统一模型 API 入口",
    description:
      "多模型路由与 API 网关：统一接入、鉴权、计费与故障转移，换一个 base_url 用上所有主流模型。页边通道——批注与传递。",
    status: "live",
    href: "https://relay.zmzai.cloud",
    supportsReturnUrl: false,
  },
  {
    id: "sandbox",
    letter: "P",
    hanzi: "沙箱",
    name: "Plate",
    tagline: "代码执行与 Agent 实验的沙箱",
    description:
      "每个任务独立容器：CPU、内存、网络与超时全程受限，跑完即焚不留残留。印版——隔离试跑，一次成型。",
    status: "live",
    href: "https://sandbox.zmzai.cloud",
    supportsReturnUrl: false,
  },
  {
    id: "workos",
    letter: "I",
    hanzi: "工作台",
    name: "Index",
    tagline: "AI 时代的个人工作台",
    description:
      "面向个人创作者的一体化工作台：收件箱、今日视图、写作与检索收齐一屏。目录——每天从这页翻起。",
    status: "building",
    href: "https://workos.zmzai.cloud",
    supportsReturnUrl: false,
  },
  {
    id: "memory",
    letter: "T",
    hanzi: "记忆",
    name: "Tome",
    tagline: "装订成册的长期记忆中心",
    description:
      "跨会话的智能体记忆：经验、偏好与项目上下文装订成册，需要时翻回。卷帙——越用越厚的那一本。",
    status: "live",
    href: "https://memory.zmzai.cloud",
    supportsReturnUrl: false,
  },
  {
    id: "data",
    letter: "D",
    hanzi: "行情",
    name: "Data",
    tagline: "统一行情服务（A股 + 加密）",
    description:
      "A股与加密货币的日线与实时报价统一服务，为 Quill、Colophon 供给行情数据，也开放 API 接入。",
    status: "live",
    href: "https://data.zmzai.cloud",
    supportsReturnUrl: false,
  },
  {
    id: "arena",
    letter: "C",
    hanzi: "竞技",
    name: "Colophon",
    tagline: "AI 交易员验证竞技场",
    description:
      "AI 交易策略在隔离沙箱真实回测，手续费滑点涨跌停照算。夏普排行、同行情对决、黑天鹅压测——每份业绩可复现、可审计，杜绝 PS 收益图。版本记——所有成绩的落款。",
    status: "live",
    href: "https://arena.zmzai.cloud",
    supportsReturnUrl: false,
  },
  {
    id: "lectern",
    letter: "L",
    hanzi: "书案",
    name: "Lectern",
    tagline: "本地运行 Agent loop 的桌面工作台",
    description:
      "Electron 桌面端：agent loop 在本机运行，断点续传、增量投影、Shiki diff、权限审计。与 Quill、Folio 同一设计系统。",
    status: "live",
    href: "https://lectern.zmzai.cloud",
    supportsReturnUrl: false,
  },
  {
    id: "muzhi",
    letter: "M",
    hanzi: "牧之",
    name: "Muzhi",
    tagline: "牧之署名站的知识产品",
    description:
      "博客 + 付费知识体系。发布内容、注册、免费信任、支付或邀请码获得权益、安全观看与下载、保存进度、反馈改进——一条经过真实业务验证的闭环。",
    status: "live",
    href: "https://muzhi.zmzai.cloud",
    supportsReturnUrl: false,
  },
];

export function statusLabel(status: ProductStatus): string {
  switch (status) {
    case "live":
      return "LIVE";
    case "building":
      return "BUILDING";
    case "planned":
      return "PLANNED";
  }
}
