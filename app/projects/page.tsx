import type { Metadata } from "next";
import Link from "next/link";

import { getLocale } from "@/lib/i18n";
import {
  getLocalizedProducts,
  statusLabel,
  type LocalizedProductLine,
} from "@/lib/projects";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return {
    title: locale === "en" ? "ZMZAI · Product Directory" : "ZMZAI · 产品目录",
  };
}

const CORE_IDS = new Set(["zheye", "lectern", "memory"]);

function ProductRow({
  product,
  locale,
}: {
  product: LocalizedProductLine;
  locale: "zh" | "en";
}) {
  const isExternal = product.href.startsWith("http");
  const domain = product.href.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const isEn = locale === "en";

  const content = (
    <>
      <span className="orbit-dir-mark">
        <span className="orbit-dir-letter">{product.letter}</span>
        <span className="orbit-dir-badge">{product.badge}</span>
      </span>
      <span className="orbit-dir-body">
        <span className="orbit-dir-titleline">
          <span className="orbit-dir-name">{product.name}</span>
          <span className="orbit-dir-status" data-status={product.status}>
            {statusLabel(product.status, locale)}
          </span>
          <span className="orbit-dir-domain">{domain}</span>
        </span>
        <span className="orbit-dir-tagline">{product.tagline}</span>
        <span className="orbit-dir-desc">{product.description}</span>
      </span>
      <span className="orbit-dir-cta">
        {isEn ? "Open" : "访问"} ↗
      </span>
    </>
  );

  if (isExternal) {
    return (
      <a
        href={product.href}
        target="_blank"
        rel="noreferrer"
        className="orbit-dir-row"
      >
        {content}
      </a>
    );
  }

  return (
    <Link href={product.href} className="orbit-dir-row">
      {content}
    </Link>
  );
}

export default async function ProjectsPage() {
  const locale = await getLocale();
  const isEn = locale === "en";
  const products = getLocalizedProducts(locale);

  const coreProducts = products.filter((item) => CORE_IDS.has(item.id));
  const infraProducts = products.filter((item) => !CORE_IDS.has(item.id));

  return (
    <div className="orbit">
      <header className="orbit-subhero">
        <span className="orbit-kicker">
          {isEn ? "Product Directory" : "产品目录"}
        </span>
        <h1>
          {isEn ? (
            <>
              Products in ZMZAI<span>.</span>
            </>
          ) : (
            <>
              ZMZAI 产品目录<span>。</span>
            </>
          )}
        </h1>
        <p className="orbit-subhero-lead">
          {isEn
            ? "Local-first open-source AI tools designed to work independently: Zheye for source-checked Markdown notes, ZMZAI Code for local repo editing, Memory for scoped agent recall, plus Relay and Sandbox."
            : "本地优先的开源 AI 工具，每款都可独立运行：用折页 Zheye 管理可核对出处的本地知识库，用 ZMZAI Code 做本地开发与验证，用 Memory 管理有出处的长期记忆，配合 Relay 与 Sandbox 组成完整基础设施。"}
        </p>
      </header>

      <section className="orbit-band">
        <div className="orbit-band-head">
          <h2>{isEn ? "Core open-source tools" : "核心开源工具"}</h2>
          <span className="orbit-band-meta">
            {isEn
              ? `${coreProducts.length} tools`
              : `${coreProducts.length} 款核心产品`}
          </span>
        </div>
        <ol className="orbit-dir-list">
          {coreProducts.map((product) => (
            <li key={product.id}>
              <ProductRow product={product} locale={locale} />
            </li>
          ))}
        </ol>
      </section>

      <section className="orbit-band">
        <div className="orbit-band-head">
          <h2>{isEn ? "Infrastructure & Hub" : "基础设施与入口"}</h2>
          <span className="orbit-band-meta">
            {isEn
              ? `${infraProducts.length} services`
              : `${infraProducts.length} 项服务`}
          </span>
        </div>
        <ol className="orbit-dir-list">
          {infraProducts.map((product) => (
            <li key={product.id}>
              <ProductRow product={product} locale={locale} />
            </li>
          ))}
        </ol>

        <div className="orbit-links">
          <Link href="/about">
            {isEn ? "Read about ZMZAI" : "了解 ZMZAI 的理念"} ↗
          </Link>
          <a
            href="https://github.com/zmzai-cloud"
            target="_blank"
            rel="noreferrer"
          >
            {isEn ? "All repositories on GitHub" : "在 GitHub 查看全部开源仓库"} ↗
          </a>
        </div>
      </section>
    </div>
  );
}
