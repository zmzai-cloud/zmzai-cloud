export type ProductStatus = "live" | "building" | "planned";

export interface ProductLine {
  /** Stable identifier; letters are presentation-only and may repeat. */
  id: string;
  /** 展示用首字母（产品名首字母，非索引体系） */
  letter: string;
  /** 中文注记（两字，展示于字母旁） */
  hanzi: string;
  /** 对外产品名 */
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
    letter: "Z",
    hanzi: "枢纽",
    name: "ZMZAI",
    tagline: "知末智云官网",
    description:
      "查看产品目录、打开工作区，管理账号和常用入口。",
    status: "live",
    href: "https://zmzai.cloud",
    supportsReturnUrl: false,
  },
  {
    id: "relay",
    letter: "R",
    hanzi: "中继",
    name: "Relay",
    tagline: "统一模型 API 网关",
    description:
      "通过兼容 OpenAI 的 API 调用模型，管理密钥、渠道、用量和费用。",
    status: "live",
    href: "https://relay.zmzai.cloud",
    supportsReturnUrl: false,
  },
  {
    id: "sandbox",
    letter: "S",
    hanzi: "沙箱",
    name: "Sandbox",
    tagline: "隔离的代码执行环境",
    description:
      "在独立容器中运行代码，管理资源限制、查看运行记录和输出。",
    status: "live",
    href: "https://sandbox.zmzai.cloud",
    supportsReturnUrl: false,
  },
  {
    id: "workos",
    letter: "W",
    hanzi: "工作台",
    name: "WorkOS",
    tagline: "个人 AI 工作空间",
    description:
      "与 AI 对话、研究问题、执行任务，将成果保存为笔记和待办。",
    status: "live",
    href: "https://workos.zmzai.cloud",
    supportsReturnUrl: false,
  },
  {
    id: "memory",
    letter: "M",
    hanzi: "记忆",
    name: "Memory",
    tagline: "长期记忆中心",
    description:
      "管理跨会话保存的偏好、经验和项目上下文，搜索和核对已记录的内容。",
    status: "live",
    href: "https://memory.zmzai.cloud",
    supportsReturnUrl: false,
  },
  {
    id: "lectern",
    letter: "C",
    hanzi: "编程",
    name: "ZMZAI Code",
    tagline: "在 Mac 上修改代码、检查差异并运行测试",
    description:
      "打开本机项目，用自然语言描述任务，查看文件改动、命令输出与测试结果。",
    status: "live",
    href: "https://lectern.zmzai.cloud",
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
