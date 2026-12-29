import type { Metadata } from "next";
import Link from "next/link";

import { getLocale } from "@/lib/i18n";
import { getLocalizedProducts, statusLabel } from "@/lib/projects";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return {
    title: locale === "en" ? "ZMZAI · Product Directory" : "ZMZAI · 产品目录",
  };
}

export default async function ProjectsPage() {
  const locale = await getLocale();
  const isEn = locale === "en";
  const products = getLocalizedProducts(locale);

  return (
    <div className="flex flex-col gap-12">
      <header className="flex flex-col gap-4">
        <p className="eyebrow">{isEn ? "Directory" : "产品目录"}</p>
        <h1 className="headline text-4xl">
          {isEn ? "Products in ZMZAI" : "ZMZAI 产品目录"}
        </h1>
        <p className="max-w-2xl text-ink-2/80">
          {isEn
            ? "Local-first open-source AI tools: Zheye for source-checked Markdown notes, ZMZAI Code for local repo editing, Memory for scoped agent recall, Relay for unified LLM APIs, and Sandbox for isolated code runs."
            : "本地优先的开源 AI 工具：用折页 Zheye 管理带出处的本地知识库，用 ZMZAI Code 做本地开发，用 Memory 管理有出处的长期记忆，应用接入模型用 Relay，隔离执行用 Sandbox。"}
        </p>
      </header>

      <ol className="flex flex-col divide-y divide-line border-y-2 border-rule">
        {products.map((p) => (
          <li key={p.id} className="py-8">
            <Link href={p.href} className="group grid grid-cols-[5.5rem_1fr] items-baseline gap-6">
              <span className="flex items-baseline gap-2.5">
                <span className="font-mono text-3xl font-bold uppercase text-ink transition-colors group-hover:text-accent">
                  {p.letter}
                </span>
                <span className={isEn ? "font-mono text-xs uppercase tracking-wider text-muted" : "font-serif text-lg text-muted"}>
                  {p.badge}
                </span>
              </span>
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <h2 className="headline text-2xl transition-colors group-hover:text-accent">
                    {p.name}
                  </h2>
                  <span className="font-mono text-[0.625rem] uppercase tracking-widest text-muted">
                    {statusLabel(p.status, locale)}
                  </span>
                  <span className="font-mono text-xs text-muted">
                    {p.href.replace(/^https?:\/\//, "")}
                  </span>
                </div>
                <p className="text-ink">{p.tagline}</p>
                <p className="max-w-2xl text-sm leading-7 text-ink/70">{p.description}</p>
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
