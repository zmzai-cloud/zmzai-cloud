"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Logo } from "@zmzai/theme";
import { LangToggle } from "@/components/lang-toggle";
import type { Locale } from "@/lib/i18n";
import type { SessionStatus } from "@/providers/auth/session";

const AUTH_URL = process.env.NEXT_PUBLIC_AUTH_URL ?? "https://auth.zmzai.cloud";

const ECOSYSTEM_URL = "https://github.com/Ulanxx";
const GITHUB_URL = "https://github.com/zmzai-cloud";

/** 工作台地址基于当前 origin，本地开发时不会误跳到生产环境 */
function workspaceUrl(): string {
  return `${window.location.origin}/workspace`;
}

/**
 * SiteHeader — 全站统一使用暗色轨道导航（.orbit-nav）。
 */
export function SiteHeader({
  sessionStatus,
  locale = "zh",
}: {
  sessionStatus: SessionStatus;
  locale?: Locale;
}) {
  const pathname = usePathname() ?? "/";
  const isHome = pathname === "/";
  const isEn = locale === "en";

  const copy = isEn
    ? {
        navLabel: "Main navigation",
        products: "Products",
        workflow: "Workflow",
        faq: "FAQ",
        projects: "Directory",
        about: "About",
        blog: "Blog",
        blogHref: "https://blog.zmzai.cloud/en",
        ecosystem: "Ecosystem",
        ecosystemAria: "Ulanxx open-source profile",
        authenticated: "Workspace",
        anonymous: "Sign in",
        unavailable: "Retry sign-in",
      }
    : {
        navLabel: "主导航",
        products: "产品",
        workflow: "工作流",
        faq: "常见问题",
        projects: "项目",
        about: "关于",
        blog: "博客",
        blogHref: "https://blog.zmzai.cloud/blog",
        ecosystem: "生态",
        ecosystemAria: "Ulanxx 开源主页",
        authenticated: "进入工作台",
        anonymous: "登录",
        unavailable: "重试验证",
      };

  const handleAuth = () => {
    window.location.assign(
      sessionStatus === "anonymous"
        ? `${AUTH_URL}/login?next=${encodeURIComponent(workspaceUrl())}`
        : workspaceUrl()
    );
  };

  const anchorPrefix = isHome ? "" : "/";

  return (
    <header className="orbit-nav">
      <Link className="orbit-brand" href="/">
        <Logo size={36} />
        ZMZAI
      </Link>
      <nav aria-label={copy.navLabel}>
        <a href={`${anchorPrefix}#products`}>{copy.products}</a>
        <a href={`${anchorPrefix}#workflow`}>{copy.workflow}</a>
        <a href={`${anchorPrefix}#faq`}>{copy.faq}</a>
        <Link
          href="/projects"
          aria-current={pathname.startsWith("/projects") ? "page" : undefined}
        >
          {copy.projects}
        </Link>
        <Link
          href="/about"
          aria-current={pathname.startsWith("/about") ? "page" : undefined}
        >
          {copy.about}
        </Link>
        <a href={copy.blogHref} target="_blank" rel="noreferrer">
          {copy.blog} ↗
        </a>
        <a
          href={ECOSYSTEM_URL}
          aria-label={copy.ecosystemAria}
          target="_blank"
          rel="noreferrer"
        >
          {copy.ecosystem} ↗
        </a>
        <a href={GITHUB_URL} target="_blank" rel="noreferrer">
          GitHub ↗
        </a>
      </nav>
      <div className="orbit-actions">
        <LangToggle locale={locale} variant="orbit" />
        <button type="button" onClick={handleAuth}>
          {copy[sessionStatus]}　↗
        </button>
      </div>
    </header>
  );
}
