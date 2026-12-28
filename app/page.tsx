import { getLocale } from "@/lib/i18n";
import { getLocalizedProducts } from "@/lib/projects";
import { TaskStory } from "@/components/task-story";

const auth = process.env.NEXT_PUBLIC_AUTH_URL ?? "https://auth.zmzai.cloud";
const downloadPage = "https://code.zmzai.cloud/download.html";
export const revalidate = 300;

async function hasCodeDownload() {
  try {
    const page = await fetch(downloadPage, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(2500),
    });
    return page.ok && (await page.text()).includes('href="https://github.com/zmzai-cloud/zmzai-code/releases/download/');
  } catch {
    return false;
  }
}

export default async function HomePage() {
  const [locale, available] = await Promise.all([getLocale(), hasCodeDownload()]);
  const isEn = locale === "en";
  const catalog = getLocalizedProducts(locale);

  const featuredOrder: Array<[string, string]> = isEn
    ? [
        ["zheye", "Local Markdown knowledge base with source-checked AI answers"],
        ["lectern", "Edit local repos, inspect visual diffs, and run tests"],
        ["memory", "Source-backed, scoped long-term memory for AI agents"],
      ]
    : [
        ["zheye", "纯本地 Markdown 知识库，AI 每句回答可跳回原文核对"],
        ["lectern", "在本地项目修改代码、查看差异、运行测试"],
        ["memory", "有出处、可限范围的 Agent 长期记忆工作台"],
      ];

  const infraOrder: Array<[string, string]> = isEn
    ? [["relay", "OpenAI-compatible LLM API gateway, routing, and billing"]]
    : [["relay", "兼容 OpenAI 的自托管模型网关、路由与计费"]];

  const products = featuredOrder.map(([id, task]) => {
    const product = catalog.find((item) => item.id === id);
    if (!product) throw new Error(`产品目录缺少 ${id}`);
    return { ...product, task };
  });

  const infra = infraOrder.map(([id, task]) => {
    const product = catalog.find((item) => item.id === id);
    if (!product) throw new Error(`产品目录缺少 ${id}`);
    return { ...product, task };
  });

  const faq: Array<[string, string]> = isEn
    ? [
        [
          "Where should I start?",
          "Start with Zheye for local Markdown notes and source-checked AI Q&A, or open ZMZAI Code when you want to edit and test a local repository directly.",
        ],
        [
          "Do products share my data automatically?",
          "No. Everything is local-first and works independently. Notes stay on your machine in Zheye, local repos stay in ZMZAI Code, and syncing to Memory is always explicit and opt-in.",
        ],
        [
          "Can I call models from my own application?",
          "Yes. Create an API key in Relay and connect any OpenAI-compatible client. Available models, quotas, and billing details are managed in your Relay console.",
        ],
        [
          "Which platforms do the desktop apps support?",
          "Both Zheye and ZMZAI Code provide native builds for Apple Silicon Mac and Windows. Check each product site for release notes and installers.",
        ],
      ]
    : [
        [
          "我应该从哪个产品开始？",
          "整理本地笔记、做可核对出处的 AI 问答，可以从折页 Zheye 开始；需要直接改本机代码、审差异并跑测试时，直接打开 ZMZAI Code。",
        ],
        [
          "产品之间会自动共享我的项目吗？",
          "不会。每款产品都坚持本地优先、独立可用：折页笔记与 ZMZAI Code 代码都留在你本机，只有你主动选择时才会同步到 Memory。",
        ],
        [
          "我可以在自己的应用里接入模型吗？",
          "可以。在 Relay 获取 API Key，按照接口文档配置兼容 OpenAI 的客户端。额度、计费和模型可用性以账户页面为准。",
        ],
        [
          "桌面端支持哪些设备？",
          "折页 Zheye 与 ZMZAI Code 均提供 Apple Silicon Mac 与 Windows 安装包。具体版本和系统要求请查看对应产品官网。",
        ],
      ];

  const zheyeHref = isEn ? "https://zheye.zmzai.cloud/en/" : "https://zheye.zmzai.cloud";

  return (
    <div className="orbit">
      <section className="orbit-hero">
        <div className="orbit-copy">
          {isEn ? (
            <>
              <h1>Turn an idea into<br/>a working product<span>.</span></h1>
              <p>Keep source-checked local notes in Zheye, ship verified code in ZMZAI Code,<br/>and back your workflow with Memory and Relay.</p>
              <div><a href="#products">Explore products　↓</a><a href="#workflow">See workflow　↗</a></div>
            </>
          ) : (
            <>
              <h1>把一个想法，<br/>做成能用的产品<span>。</span></h1>
              <p>用折页管理可核对出处的本地知识，用 ZMZAI Code 写代码、跑测试，<br/>配合 Memory 与 Relay 跑通完整开发流。</p>
              <div><a href="#products">选择产品　↓</a><a href="#workflow">查看任务示例　↗</a></div>
            </>
          )}
        </div>
        <div className="orbit-art" aria-hidden="true"/>
      </section>
      <div className="orbit-index">
        {products.slice(0, 3).map(({ id, name, task, href }) => (
          <a key={id} href={href}>
            <strong>{name}<span>↗</span></strong>
            <p>{task}</p>
          </a>
        ))}
      </div>
      <TaskStory locale={locale} />
      <section id="products" className="orbit-section">
        <span className="orbit-kicker">{isEn ? "Core open-source tools" : "核心开源产品"}</span>
        <h2>{isEn ? "What are you building today?" : "你今天想做什么？"}</h2>
        {products.map(({ id, name, task, href, status }) => {
          const label =
            id === "lectern" && !available
              ? isEn
                ? "Coming soon "
                : "即将上线 "
              : status === "building"
                ? isEn
                  ? "Beta "
                  : "内测 "
                : "";
          return (
            <a className="orbit-product" key={id} href={href}>
              <strong>{name}</strong>
              <span>{task}</span>
              <small>{label}↗</small>
            </a>
          );
        })}
        <div className="orbit-infra">
          <span className="orbit-kicker">{isEn ? "Infrastructure" : "基础设施"}</span>
          {infra.map(({ id, name, task, href }) => (
            <a className="orbit-product" key={id} href={href}>
              <strong>{name}</strong>
              <span>{task}</span>
              <small>↗</small>
            </a>
          ))}
        </div>
        <div className="orbit-links">
          <a href="/projects">{isEn ? "Full directory (incl. Sandbox)" : "查看全部产品（含 Sandbox）"} ↗</a>
        </div>
      </section>
      <section id="faq" className="orbit-section">
        <span className="orbit-kicker">{isEn ? "FAQ" : "常见问题"}</span>
        <h2>{isEn ? "Before you get started" : "开始使用之前"}</h2>
        {faq.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
        <div className="orbit-links">
          <a href={zheyeHref}>{isEn ? "Try Zheye" : "体验折页 Zheye"} ↗</a>
          <a href={downloadPage}>
            {available
              ? isEn
                ? "Download ZMZAI Code"
                : "下载 ZMZAI Code"
              : isEn
                ? "ZMZAI Code · Coming soon"
                : "ZMZAI Code 即将上线"}{" "}
            ↗
          </a>
          <a href="https://relay.zmzai.cloud/docs">{isEn ? "API Docs" : "接口文档"} ↗</a>
          <a href={`${auth}/register`}>{isEn ? "Create account" : "注册账号"} ↗</a>
        </div>
      </section>
    </div>
  );
}
