import type { Locale } from "@/lib/i18n";

export type ProductStatus = "live" | "building" | "planned";

export interface ProductLine {
  /** 稳定标识；首字母仅作视觉展示，可重复。 */
  id: string;
  /** 展示用首字母（产品名首字母，非索引体系） */
  letter: string;
  /** 中文注记（两字，展示于字母旁） */
  hanzi: string;
  /** 英文短标（英文界面下展示于字母旁） */
  enLabel: string;
  /** 对外产品名 */
  name: string;
  /** 英文产品名 */
  enName: string;
  /** 一句话介绍（中文） */
  tagline: string;
  /** 一句话介绍（英文） */
  enTagline: string;
  /** 详细描述（中文） */
  description: string;
  /** 详细描述（英文） */
  enDescription: string;
  status: ProductStatus;
  href: string;
  /** 英文界面入口，未指定时复用 href */
  enHref?: string;
  supportsReturnUrl: boolean;
  /** 项目级强调色（design.md ## Variants），仅 sub-project 覆盖 */
  accent?: string;
}

export interface LocalizedProductLine {
  id: string;
  letter: string;
  badge: string;
  name: string;
  tagline: string;
  description: string;
  status: ProductStatus;
  href: string;
  supportsReturnUrl: boolean;
  accent?: string;
}

export const allProducts: ProductLine[] = [
  {
    id: "hub",
    letter: "Z",
    hanzi: "枢纽",
    enLabel: "Hub",
    name: "ZMZAI",
    enName: "ZMZAI",
    tagline: "ZMZAI 官网",
    enTagline: "ZMZAI Product Hub",
    description:
      "查看产品目录、打开工作区，管理账号和常用入口。",
    enDescription:
      "Browse ZMZAI tools, open your workspace, and manage your account and shortcuts.",
    status: "live",
    href: "https://zmzai.cloud",
    supportsReturnUrl: false,
  },
  {
    id: "zheye",
    letter: "Z",
    hanzi: "折页",
    enLabel: "Notes",
    name: "折页 Zheye",
    enName: "Zheye",
    tagline: "本地优先的开源 AI 知识库",
    enTagline: "Local-first open-source AI knowledge base",
    description:
      "纯 Markdown 保存在本机，用双向链接整理资料，AI 每条回答都能一键跳回原文核对出处。",
    enDescription:
      "Keep notes as plain Markdown on your machine, connect ideas with backlinks, and trace every AI answer back to the exact source.",
    status: "live",
    href: "https://zheye.zmzai.cloud",
    enHref: "https://zheye.zmzai.cloud/en/",
    supportsReturnUrl: false,
  },
  {
    id: "lectern",
    letter: "C",
    hanzi: "编程",
    enLabel: "Code",
    name: "ZMZAI Code",
    enName: "ZMZAI Code",
    tagline: "在本地修改代码、审阅差异并运行测试",
    enTagline: "Edit local repos, review diffs, and run tests",
    description:
      "打开本机项目，用自然语言描述任务，逐处审阅文件改动、命令输出与测试结果。",
    enDescription:
      "Open a local repository, describe tasks in natural language, inspect visual diffs, command logs, and test results.",
    status: "live",
    href: "https://code.zmzai.cloud",
    enHref: "https://code.zmzai.cloud/en/",
    supportsReturnUrl: false,
  },
  {
    id: "memory",
    letter: "M",
    hanzi: "记忆",
    enLabel: "Memory",
    name: "Memory",
    enName: "Memory",
    tagline: "有出处的 Agent 长期记忆工作台",
    enTagline: "Source-backed scoped memory for AI agents",
    description:
      "管理跨会话保存的偏好、经验和项目上下文，每条记忆可追溯来源、可限定适用范围。",
    enDescription:
      "Manage cross-session preferences, decisions, and project context with traceable sources and explicit scope control.",
    status: "live",
    href: "https://memory.zmzai.cloud",
    enHref: "https://memory.zmzai.cloud/en",
    supportsReturnUrl: false,
  },
  {
    id: "relay",
    letter: "R",
    hanzi: "中继",
    enLabel: "Relay",
    name: "Relay",
    enName: "Relay",
    tagline: "统一模型 API 网关",
    enTagline: "Unified OpenAI-compatible LLM API gateway",
    description:
      "通过兼容 OpenAI 的 API 调用模型，管理密钥、渠道、用量和费用。",
    enDescription:
      "Call models through an OpenAI-compatible API with multi-channel routing, key management, usage tracking, and billing.",
    status: "live",
    href: "https://relay.zmzai.cloud",
    supportsReturnUrl: false,
  },
  {
    id: "sandbox",
    letter: "S",
    hanzi: "沙箱",
    enLabel: "Sandbox",
    name: "Sandbox",
    enName: "Sandbox",
    tagline: "隔离的代码执行环境",
    enTagline: "Isolated code execution environment",
    description:
      "在独立容器中运行代码，管理资源限制、查看运行记录和输出。",
    enDescription:
      "Run code inside isolated containers with resource limits, execution history, and live logs.",
    status: "live",
    href: "https://sandbox.zmzai.cloud",
    supportsReturnUrl: false,
  },
];

export function localizeProduct(
  product: ProductLine,
  locale: Locale
): LocalizedProductLine {
  const isEn = locale === "en";
  return {
    id: product.id,
    letter: product.letter,
    badge: isEn ? product.enLabel : product.hanzi,
    name: isEn ? product.enName : product.name,
    tagline: isEn ? product.enTagline : product.tagline,
    description: isEn ? product.enDescription : product.description,
    status: product.status,
    href: isEn && product.enHref ? product.enHref : product.href,
    supportsReturnUrl: product.supportsReturnUrl,
    accent: product.accent,
  };
}

export function getLocalizedProducts(locale: Locale): LocalizedProductLine[] {
  return allProducts.map((item) => localizeProduct(item, locale));
}

export function statusLabel(status: ProductStatus, locale: Locale = "zh"): string {
  switch (status) {
    case "live":
      return "LIVE";
    case "building":
      return locale === "en" ? "BUILDING" : "BUILDING";
    case "planned":
      return locale === "en" ? "PLANNED" : "PLANNED";
  }
}
