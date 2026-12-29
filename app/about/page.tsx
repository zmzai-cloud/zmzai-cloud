import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@zmzai/theme";
import { getLocale } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return {
    title: locale === "en" ? "About · ZMZAI" : "关于 · ZMZAI",
    description:
      locale === "en"
        ? "Why ZMZAI builds local-first, source-backed open-source AI tools."
        : "为什么 ZMZAI 坚持做本地优先、可核对出处、独立可用的开源 AI 工具。",
  };
}

export default async function AboutPage() {
  const locale = await getLocale();
  const isEn = locale === "en";
  const blogHref = isEn
    ? "https://blog.zmzai.cloud/en"
    : "https://blog.zmzai.cloud/blog";

  const principles = isEn
    ? [
        {
          num: "01",
          title: "Local-first by default",
          body: "Your notes stay as plain Markdown on disk in Zheye; your repositories stay local in ZMZAI Code. Nothing is uploaded behind your back, and you can inspect, back up, or migrate every file anytime.",
        },
        {
          num: "02",
          title: "Every output is verifiable",
          body: "AI is only useful when you can check its work. Zheye links every answer back to the exact source passage, ZMZAI Code shows visual diffs alongside real test runs, and Memory tracks source and scope.",
        },
        {
          num: "03",
          title: "Independent, composable tools",
          body: "No forced all-in-one lock-in. Pick one tool for the job in front of you, or connect them with Relay and Sandbox when you need unified model routing and isolated execution.",
        },
      ]
    : [
        {
          num: "01",
          title: "默认本地优先",
          body: "折页 Zheye 的笔记以纯 Markdown 留在你本机，ZMZAI Code 直接在你的本地仓库里改代码。不会在后台悄悄同步数据，文件随时可读、可备份、可迁走。",
        },
        {
          num: "02",
          title: "每一步都能核对出处",
          body: "AI 真正好用，前提是结果经得起核查。折页的每句回答都能一键跳回原文段落，ZMZAI Code 把改动差异和真实测试结果并排呈现，Memory 给每条长期记忆标明来源和适用范围。",
        },
        {
          num: "03",
          title: "独立可用，按需组合",
          body: "不强迫绑定全家桶。每款工具都可以单独下载、独立运行；当你希望统一管理模型密钥、路由计费或隔离执行代码时，再按需接入 Relay 和 Sandbox。",
        },
      ];

  const workflowNotes = isEn
    ? [
        {
          step: "KNOWLEDGE",
          name: "Zheye",
          detail:
            "Organize research and reading notes locally, then ask AI with clickable citations back to your own files.",
        },
        {
          step: "BUILD",
          name: "ZMZAI Code",
          detail:
            "Turn specifications into real edits in a local repo, review every diff, and verify with your own test suite.",
        },
        {
          step: "CONTEXT & INFRA",
          name: "Memory · Relay · Sandbox",
          detail:
            "Carry scoped preferences across sessions, route requests through a self-hosted OpenAI-compatible gateway, and run untrusted code in isolation.",
        },
      ]
    : [
        {
          step: "知识与检索",
          name: "折页 Zheye",
          detail:
            "用纯本地 Markdown 整理资料和阅读笔记，让 AI 的每句总结都能直接跳回你自己的原文核对。",
        },
        {
          step: "编码与验证",
          name: "ZMZAI Code",
          detail:
            "把需求直接落到本地仓库的真实改动上，逐处审阅 diff、查看命令输出并跑通本地测试。",
        },
        {
          step: "记忆与底座",
          name: "Memory · Relay · Sandbox",
          detail:
            "跨会话沉淀可追溯、可限范围的长期记忆，通过兼容 OpenAI 的自托管网关管理模型调用，并在隔离容器里安全执行代码。",
        },
      ];

  return (
    <div className="orbit">
      <header className="orbit-subhero">
        <span className="orbit-kicker">
          {isEn ? "About ZMZAI" : "关于 ZMZAI"}
        </span>
        <h1>
          {isEn ? (
            <>
              Local-first, verifiable<br />
              open-source AI tools<span>.</span>
            </>
          ) : (
            <>
              做本地优先、可核对的<br />
              开源 AI 工具<span>。</span>
            </>
          )}
        </h1>
        <p className="orbit-subhero-lead">
          {isEn
            ? "AI shouldn't be a black box that locks away your notes and code. ZMZAI is a focused suite of open-source tools built around one rule: you keep your files, and you can verify every step."
            : "AI 不该是一个把你的笔记和代码锁进黑盒的云端服务。ZMZAI 是一组围绕同一条原则打造的开源工具：数据留在你手边，AI 的每一步输出都经得起核对。"}
        </p>
      </header>

      <section className="orbit-band">
        <div className="orbit-band-head">
          <h2>{isEn ? "Three principles" : "三条核心原则"}</h2>
          <span className="orbit-band-meta">
            {isEn ? "How we build" : "产品取舍"}
          </span>
        </div>
        <div className="orbit-principles">
          {principles.map((item) => (
            <article key={item.num} className="orbit-panel">
              <span className="orbit-panel-num">{item.num}</span>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="orbit-band">
        <div className="orbit-band-head">
          <h2>{isEn ? "How the pieces fit" : "工具如何协同"}</h2>
          <span className="orbit-band-meta">
            {isEn ? "Idea → Shipped product" : "从想法到可用产品"}
          </span>
        </div>
        <ol className="orbit-dir-list">
          {workflowNotes.map((item) => (
            <li key={item.name} className="orbit-dir-row" data-static="true">
              <span className="orbit-dir-badge">{item.step}</span>
              <span className="orbit-dir-body">
                <span className="orbit-dir-name">{item.name}</span>
                <span className="orbit-dir-desc">{item.detail}</span>
              </span>
              <span aria-hidden="true" />
            </li>
          ))}
        </ol>
      </section>

      <section className="orbit-band">
        <div className="orbit-band-head">
          <h2>{isEn ? "Behind ZMZAI" : "作者与开源"}</h2>
          <span className="orbit-band-meta">Hangzhou · Open Source</span>
        </div>
        <div className="orbit-author-card">
          <div className="orbit-logo-invert">
            <Logo size={52} />
          </div>
          <div className="orbit-author-body">
            <h3>{isEn ? "Built by Muzhi (牧之)" : "由牧之（Muzhi）独立开发维护"}</h3>
            <p>
              {isEn
                ? "I'm an indie developer based in Hangzhou. I build ZMZAI in the open under Apache-2.0 and write field notes about the small interaction and engineering decisions behind local-first AI software."
                : "我在杭州做独立开发，以 Apache-2.0 协议持续开源 ZMZAI 下的工具，同时在博客里记录做本地优先 AI 软件时那些容易被忽略的交互与工程取舍。"}
            </p>
            <div className="orbit-links" style={{ marginTop: "8px" }}>
              <Link href="/projects">
                {isEn ? "Browse product directory" : "查看全部产品"} ↗
              </Link>
              <a href={blogHref} target="_blank" rel="noreferrer">
                {isEn ? "Read field notes" : "阅读博客"} ↗
              </a>
              <a
                href="https://github.com/zmzai-cloud"
                target="_blank"
                rel="noreferrer"
              >
                GitHub (zmzai-cloud) ↗
              </a>
              <a
                href="https://github.com/Ulanxx"
                target="_blank"
                rel="noreferrer"
              >
                {isEn ? "Author profile (Ulanxx)" : "作者主页 (Ulanxx)"} ↗
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
