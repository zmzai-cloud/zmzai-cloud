"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n";

interface Scene {
  title: string;
  product: string;
  href: string;
  text: string;
  lines: string[];
}

const scenesByLocale: Record<Locale, Scene[]> = {
  zh: [
    {
      title: "核对文档出处",
      product: "折页 Zheye",
      href: "https://zheye.zmzai.cloud",
      text: "在本地 Markdown 知识库里查免邮规则，点击引用编号直接跳回原文核对边界条件。",
      lines: [
        "docs/shipping-policy.md · [1]",
        "订单满 99 元（含 99.00）免 8 元基础运费。",
        "复现条件：不使用优惠券，商品合计 ¥99.00。",
      ],
    },
    {
      title: "修复并跑测试",
      product: "ZMZAI Code",
      href: "https://code.zmzai.cloud",
      text: "在本机项目打开差异，修正临界值判断并直接运行回归测试。",
      lines: [
        "src/shipping.ts",
        "−  if (subtotal > 99) return 0;",
        "+  if (subtotal >= 99) return 0;",
        "✓  3 passed   0 failed",
      ],
    },
    {
      title: "沉淀项目记忆",
      product: "Memory",
      href: "https://memory.zmzai.cloud",
      text: "将本次修复结论与来源写入项目记忆，限定作用域供后续会话准确召回。",
      lines: [
        "scope: project/store-checkout",
        "rule: 免邮边界含 99.00（>= 99）",
        "+  source: docs/shipping-policy.md · 已核对",
      ],
    },
  ],
  en: [
    {
      title: "Check the source",
      product: "Zheye",
      href: "https://zheye.zmzai.cloud/en/",
      text: "Query your local Markdown vault for shipping rules and jump straight to the exact source line.",
      lines: [
        "docs/shipping-policy.md · [1]",
        "Orders of $99.00 or more qualify for free standard shipping.",
        "Repro: no coupon applied, cart subtotal = $99.00.",
      ],
    },
    {
      title: "Fix & verify locally",
      product: "ZMZAI Code",
      href: "https://code.zmzai.cloud/en/",
      text: "Inspect the visual diff on your machine, fix the boundary check, and run regression tests.",
      lines: [
        "src/shipping.ts",
        "−  if (subtotal > 99) return 0;",
        "+  if (subtotal >= 99) return 0;",
        "✓  3 passed   0 failed",
      ],
    },
    {
      title: "Save scoped memory",
      product: "Memory",
      href: "https://memory.zmzai.cloud/en",
      text: "Record the verified rule with its source and scope so future agent sessions stay accurate.",
      lines: [
        "scope: project/store-checkout",
        "rule: Free shipping threshold is inclusive (>= 99)",
        "+  source: docs/shipping-policy.md · verified",
      ],
    },
  ],
};

export function TaskStory({ locale = "zh" }: { locale?: Locale }) {
  const [index, setIndex] = useState(0);
  const isEn = locale === "en";
  const scenes = scenesByLocale[locale];
  const scene = scenes[index];

  return (
    <section id="workflow" className="orbit-section">
      <span className="orbit-kicker">{isEn ? "Workflow example" : "工作流示例"}</span>
      <h2>
        {isEn
          ? "Why did a $99 order still get charged shipping?"
          : "订单满 99 元，为何还收运费？"}
      </h2>
      <div className="orbit-story">
        <div role="group" aria-label={isEn ? "Inspect workflow steps" : "查看示例步骤"}>
          {scenes.map((s, i) => (
            <button
              type="button"
              key={s.title}
              aria-pressed={index === i}
              onClick={() => setIndex(i)}
            >
              <small>0{i + 1}</small>
              {s.title}
              <span>{s.product}</span>
            </button>
          ))}
        </div>
        <div className="orbit-example" aria-live="polite">
          <p>{scene.text}</p>
          <pre>
            {scene.lines.map((line) => (
              <span key={line} data-tone={line[0]}>
                {line}
              </span>
            ))}
          </pre>
          <a href={scene.href}>
            {isEn ? `Open ${scene.product}` : `打开 ${scene.product}`} ↗
          </a>
        </div>
      </div>
    </section>
  );
}
