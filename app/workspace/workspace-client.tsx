"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import type { Locale } from "@/lib/i18n";
import type { LocalizedProductLine } from "@/lib/projects";
import { LogoutButton } from "@/components/logout-button";

const HISTORY_LIMIT = 5;
type HistoryItem = { id: string; at: string };

function readHistory(
  userId: string,
  products: LocalizedProductLine[]
): HistoryItem[] {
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
      .filter(
        (item, index, items) =>
          items.findIndex((candidate) => candidate.id === item.id) === index
      )
      .slice(0, HISTORY_LIMIT);
    localStorage.setItem(key, JSON.stringify(next));
    setRecent(next);
    window.location.assign(product.href);
  };

  return (
    <div className="orbit">
      <header className="orbit-subhero">
        <div className="orbit-subhero-top">
          <span className="orbit-kicker">
            {isEn ? `Workspace · ${userName}` : `个人工作台 · ${userName}`}
          </span>
          <LogoutButton userId={userId} locale={locale} />
        </div>
        <h1>
          {isEn ? (
            <>
              Launch your ZMZAI tools<br />
              from one place<span>.</span>
            </>
          ) : (
            <>
              从这里，进入 ZMZAI 的<br />
              AI 产品系统<span>。</span>
            </>
          )}
        </h1>
        <p className="orbit-subhero-lead">
          {isEn
            ? "Jump straight into live tools. Each product works independently and keeps your data under your control."
            : "先用已经可用的产品。每款产品独立运行，数据与权限由你掌控。"}
        </p>
      </header>

      <section className="orbit-band">
        <div className="orbit-band-head">
          <h2>{isEn ? "Recently opened" : "最近打开"}</h2>
          <span className="orbit-band-meta">
            {isEn ? "Saved on this device" : "本设备记录"}
          </span>
        </div>
        {recent.length ? (
          <ol className="orbit-dir-list">
            {recent.map((item) => {
              const product = productMap.get(item.id);
              if (!product) return null;
              return (
                <li key={product.id}>
                  <button
                    type="button"
                    onClick={() => markAndOpen(product)}
                    className="orbit-dir-row"
                  >
                    <span className="orbit-dir-mark">
                      <span className="orbit-dir-letter">{product.letter}</span>
                      <span className="orbit-dir-badge">{product.badge}</span>
                    </span>
                    <span className="orbit-dir-body">
                      <span className="orbit-dir-name">{product.name}</span>
                      <span className="orbit-dir-desc">{product.tagline}</span>
                    </span>
                    <span className="orbit-dir-cta">
                      {isEn ? "Open again" : "再次进入"} ↗
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="orbit-empty">
            {isEn
              ? "Products you open will appear here for quick access."
              : "打开产品后，它会出现在这里。"}
          </p>
        )}
      </section>

      <section className="orbit-band">
        <div className="orbit-band-head">
          <h2>{isEn ? "Available now" : "现在可用"}</h2>
          <span className="orbit-band-meta">
            {isEn ? `${available.length} live` : `${available.length} 款可用`}
          </span>
        </div>
        <ol className="orbit-dir-list">
          {available.map((product) => (
            <li key={product.id}>
              <button
                type="button"
                onClick={() => markAndOpen(product)}
                className="orbit-dir-row"
              >
                <span className="orbit-dir-mark">
                  <span className="orbit-dir-letter">{product.letter}</span>
                  <span className="orbit-dir-badge">{product.badge}</span>
                </span>
                <span className="orbit-dir-body">
                  <span className="orbit-dir-name">{product.name}</span>
                  <span className="orbit-dir-desc">{product.tagline}</span>
                </span>
                <span className="orbit-dir-cta">
                  {isEn ? "Open" : "进入产品"} ↗
                </span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      {building.length > 0 && (
        <section className="orbit-band">
          <div className="orbit-band-head">
            <h2>{isEn ? "In progress" : "正在建设"}</h2>
          </div>
          <ol className="orbit-dir-list">
            {building.map((product) => (
              <li
                key={product.id}
                className="orbit-dir-row"
                data-static="true"
              >
                <span className="orbit-dir-mark">
                  <span className="orbit-dir-letter">{product.letter}</span>
                  <span className="orbit-dir-badge">{product.badge}</span>
                </span>
                <span className="orbit-dir-body">
                  <span className="orbit-dir-name">{product.name}</span>
                  <span className="orbit-dir-desc">{product.tagline}</span>
                </span>
                <span className="orbit-dir-status" data-status={product.status}>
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

      <section className="orbit-band">
        <div className="orbit-links" style={{ marginTop: 0 }}>
          <Link href="/projects">
            {isEn ? "Browse full product directory" : "查看完整产品目录"} ↗
          </Link>
          <Link href="/about">
            {isEn ? "About ZMZAI" : "关于 ZMZAI"} ↗
          </Link>
        </div>
      </section>
    </div>
  );
}
