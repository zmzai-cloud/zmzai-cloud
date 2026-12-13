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
    name: "WorkOS",
    tagline: "个人 AI 工作空间",
    description:
      "在同一个工作空间里整理想法、研究问题、执行任务，把结果留在项目、笔记和待办里。",
    status: "live",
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
