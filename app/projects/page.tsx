import Link from "next/link";

import { allProducts, statusLabel } from "@/lib/projects";

export const metadata = {
  title: "产品线 · zmzai.cloud",
};

export default function ProjectsPage() {
  return (
    <div className="flex flex-col gap-12">
      <header className="flex flex-col gap-4">
        <p className="eyebrow">产品目录</p>
        <h1 className="headline text-4xl">知末智云里的工程</h1>
        <p className="max-w-2xl text-ink-2/80">
          日常工作从 WorkOS 开始。对话、研究、任务执行和审批都在同一处完成。
          本地开发用 ZMZAI Code，应用接入模型用 Relay。
        </p>
      </header>

      <ol className="flex flex-col divide-y divide-line border-y-2 border-rule">
        {allProducts.map((p) => (
          <li key={p.id} className="py-8">
            <Link href={p.href} className="group grid grid-cols-[5rem_1fr] items-baseline gap-6">
              <span className="flex items-baseline gap-3">
                <span className="font-mono text-3xl font-bold uppercase text-ink transition-colors group-hover:text-accent">
                  {p.letter}
                </span>
                <span className="font-serif text-lg text-muted">{p.hanzi}</span>
              </span>
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <h2 className="headline text-2xl transition-colors group-hover:text-accent">
                    {p.name}
                  </h2>
                  <span className="font-mono text-[0.625rem] uppercase tracking-widest text-muted">
                    {statusLabel(p.status)}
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
