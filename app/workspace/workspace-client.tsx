"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import type { Locale } from "@/lib/i18n";
import type { LocalizedProductLine } from "@/lib/projects";
import { LogoutButton } from "@/components/logout-button";

const HISTORY_LIMIT = 5;
type HistoryItem = { id: string; at: string };

function readHistory(userId: string, products: LocalizedProductLine[]): HistoryItem[] {
  const productMap = new Map(products.map((product) => [product.id, product]));
  try {
    const raw = localStorage.getItem(`zmzai-hub-recent:${userId}`);
    const parsed = JSON.parse(raw ?? "[]") as unknown;
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const valid = parsed
      .filter((item): item is HistoryItem => {
        if (!item || typeof item !== "object") return false;
        const value = item as Partial<HistoryItem>;
        return (
          typeof value.id === "string" &&
          productMap.has(value.id) &&
          typeof value.at === "string" &&
          !Number.isNaN(Date.parse(value.at))
        );
      })
      .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
      .filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      })
      .slice(0, HISTORY_LIMIT);
    localStorage.setItem(`zmzai-hub-recent:${userId}`, JSON.stringify(valid));
    return valid;
  } catch {
    localStorage.removeItem(`zmzai-hub-recent:${userId}`);
    return [];
  }
}

export function WorkspaceClient({
  userId,
  userName,
  products,
  locale = "zh",
}: {
  userId: string;
  userName: string;
  products: LocalizedProductLine[];
  locale?: Locale;
}) {
  const isEn = locale === "en";
  const [recent, setRecent] = useState<HistoryItem[]>([]);
  useEffect(() => setRecent(readHistory(userId, products)), [userId, products]);
  const productMap = new Map(products.map((product) => [product.id, product]));
  const available = products.filter((product) => product.status === "live");
  const building = products.filter((product) => product.status !== "live");

  const markAndOpen = (product: LocalizedProductLine) => {
    const key = `zmzai-hub-recent:${userId}`;
    const next = [{ id: product.id, at: new Date().toISOString() }, ...recent]
      .filter((item, index, items) => items.findIndex((candidate) => candidate.id === item.id) === index)
      .slice(0, HISTORY_LIMIT);
    localStorage.setItem(key, JSON.stringify(next));
    setRecent(next);
    window.location.assign(product.href);
  };

  return (
    <div className="flex flex-col gap-16">
      <header className="flex flex-col gap-5 border-b-2 border-rule pb-10">
        <div className="flex items-center justify-between gap-4">
          <p className="eyebrow">
            {isEn ? `Workspace · ${userName}` : `个人工作台 · ${userName}`}
          </p>
          <LogoutButton userId={userId} locale={locale} />
        </div>
        <h1 className="headline max-w-3xl text-4xl sm:text-5xl">
          {isEn
            ? "Launch your ZMZAI tools from one place."
            : "从这里，进入 ZMZAI 的 AI 产品系统。"}
        </h1>
        <p className="max-w-2xl text-lg leading-8 text-ink/75">
          {isEn
            ? "Jump straight into live tools. Each product works independently and keeps your data under your control."
            : "先用已经可用的产品。每款产品独立运行，数据与权限由你掌控。"}
        </p>
      </header>

      <section className="flex flex-col gap-7">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="headline text-2xl">{isEn ? "Recently opened" : "最近打开"}</h2>
          <span className="eyebrow">{isEn ? "Saved on this device" : "本设备记录"}</span>
        </div>
        {recent.length ? (
          <ol className="flex flex-col divide-y divide-line border-y border-rule">
            {recent.map((item) => {
              const product = productMap.get(item.id);
              if (!product) return null;
              return (
                <li key={product.id}>
                  <button
                    type="button"
                    onClick={() => markAndOpen(product)}
                    className="group grid w-full gap-3 py-5 text-left sm:grid-cols-[7.5rem_1fr_auto] sm:items-baseline"
                  >
                    <span className="font-mono text-xl text-muted">
                      {product.letter} · {product.badge}
                    </span>
                    <span>
                      <span className="headline block text-xl transition-colors group-hover:text-accent">
                        {product.name}
                      </span>
                      <span className="text-sm text-ink/70">{product.tagline}</span>
                    </span>
                    <span className="font-mono text-xs text-accent-readable">
                      {isEn ? "Open again →" : "再次进入 →"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="border-y border-line py-6 text-sm text-muted">
            {isEn
              ? "Products you open will appear here for quick access."
              : "打开产品后，它会出现在这里。"}
          </p>
        )}
      </section>

      <section className="flex flex-col gap-7">
        <h2 className="headline text-2xl">{isEn ? "Available now" : "现在可用"}</h2>
        <ol className="flex flex-col divide-y divide-line border-y border-rule">
          {available.map((product) => (
            <li key={product.id}>
              <button
                type="button"
                onClick={() => markAndOpen(product)}
                className="group grid w-full gap-3 py-6 text-left sm:grid-cols-[7.5rem_1fr_auto] sm:items-baseline"
              >
                <span className="font-mono text-xl">
                  {product.letter} · {product.badge}
                </span>
                <span>
                  <span className="headline block text-xl transition-colors group-hover:text-accent">
                    {product.name}
                  </span>
                  <span className="text-ink/70">{product.tagline}</span>
                </span>
                <span className="font-mono text-xs text-accent-readable">
                  {isEn ? "Open →" : "进入产品 →"}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      {building.length > 0 && (
        <section className="flex flex-col gap-7">
          <h2 className="headline text-2xl">{isEn ? "In progress" : "正在建设"}</h2>
          <ol className="flex flex-col divide-y divide-line border-y border-line">
            {building.map((product) => (
              <li
                key={product.id}
                className="grid gap-3 py-6 sm:grid-cols-[7.5rem_1fr_auto] sm:items-baseline"
              >
                <span className="font-mono text-xl text-muted">
                  {product.letter} · {product.badge}
                </span>
                <span>
                  <span className="headline block text-xl">{product.name}</span>
                  <span className="text-ink/70">{product.tagline}</span>
                </span>
                <span className="font-mono text-xs text-muted">
                  {product.status === "planned"
                    ? isEn
                      ? "Planned"
                      : "计划中"
                    : isEn
                      ? "Building"
                      : "建设中"}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="rule-top flex flex-col gap-6 pt-12">
        <h2 className="headline text-2xl">{isEn ? "Full directory" : "完整产品矩阵"}</h2>
        <p className="max-w-2xl text-ink/70">
          {isEn
            ? "Each tool runs independently and can be adopted on its own without locking you into the rest of the suite."
            : "每条产品线独立运行，可按需单独使用，也共享统一的账号与入口。"}
        </p>
        <Link
          href="/projects"
          className="font-mono text-sm text-accent-readable underline underline-offset-4"
        >
          {isEn ? "Browse all products →" : "查看全部项目 →"}
        </Link>
      </section>
    </div>
  );
}
