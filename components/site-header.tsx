"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Logo, Button, NavShell, navItemClass } from "@zmzai/theme";
import { LangToggle } from "@/components/lang-toggle";
import type { Locale } from "@/lib/i18n";

const AUTH_URL = process.env.NEXT_PUBLIC_AUTH_URL ?? "https://auth.zmzai.cloud";

const ECOSYSTEM_URL = "https://github.com/Ulanxx";
const GITHUB_URL = "https://github.com/zmzai-cloud";

/** 工作台地址基于当前 origin，本地开发时不会误跳到生产环境 */
function workspaceUrl(): string {
  return `${window.location.origin}/workspace`;
}

/**
 * SiteHeader — 首页使用暗色轨道导航，其余子页使用 theme NavShell。
 */
export function SiteHeader({
  isAuthenticated = false,
  locale = "zh",
}: {
  isAuthenticated?: boolean;
  locale?: Locale;
}) {
  const pathname = usePathname() ?? "/";
  const isEn = locale === "en";

  const copy = isEn
    ? {
        navLabel: "Main navigation",
        products: "Products",
        workflow: "Workflow",
        faq: "FAQ",
        projects: "Directory",
        blog: "Blog",
        blogHref: "https://blog.zmzai.cloud/en",
        ecosystem: "Ecosystem",
        ecosystemAria: "Ulanxx open-source profile",
        workspace: "Workspace",
        login: "Sign in",
      }
    : {
        navLabel: "主导航",
        products: "产品",
        workflow: "工作流",
        faq: "常见问题",
        projects: "项目",
        blog: "博客",
        blogHref: "https://blog.zmzai.cloud/blog",
        ecosystem: "生态",
        ecosystemAria: "Ulanxx 开源主页",
        workspace: "进入工作台",
        login: "登录",
      };

  const handleAuth = () => {
    window.location.assign(
      isAuthenticated
        ? workspaceUrl()
        : `${AUTH_URL}/login?next=${encodeURIComponent(workspaceUrl())}`
    );
  };

  if (pathname === "/") {
    return (
      <header className="orbit-nav">
        <a className="orbit-brand" href="/"><Logo size={36}/>ZMZAI</a>
        <nav aria-label={copy.navLabel}>
          <a href="#products">{copy.products}</a>
          <a href="#workflow">{copy.workflow}</a>
          <a href="#faq">{copy.faq}</a>
          <a href="/projects">{copy.projects}</a>
          <a href={copy.blogHref}>{copy.blog} ↗</a>
          <a href={ECOSYSTEM_URL} aria-label={copy.ecosystemAria}>{copy.ecosystem} ↗</a>
          <a href={GITHUB_URL}>GitHub ↗</a>
        </nav>
        <div className="orbit-actions">
          <LangToggle locale={locale} variant="orbit" />
          <button type="button" onClick={handleAuth}>
            {isAuthenticated ? copy.workspace : copy.login}　↗
          </button>
        </div>
      </header>
    );
  }

  return (
    <NavShell
      brandHref="/"
      badge={
        <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[11px] text-ink-3">
          zmzai.cloud
        </span>
      }
      actions={
        <div className="flex items-center gap-2">
          <LangToggle locale={locale} variant="light" />
          <Button
            type="button"
            className="bg-ink text-paper hover:bg-ink/85"
            onClick={handleAuth}
          >
            {isAuthenticated ? copy.workspace : copy.login}
          </Button>
        </div>
      }
    >
      {[
        { label: copy.products, href: "/#products" },
        { label: copy.workflow, href: "/#workflow" },
        { label: copy.faq, href: "/#faq" },
      ].map((item) => (
        <a
          key={item.label}
          href={item.href}
          className={navItemClass(false)}
        >
          {item.label}
        </a>
      ))}
      <Link href="/projects" className={navItemClass(pathname.startsWith("/projects"))}>
        {copy.projects}
      </Link>
      <a
        href={copy.blogHref}
        target="_blank"
        rel="noreferrer"
        className={navItemClass(false)}
      >
        {copy.blog}
      </a>
      <a
        href={ECOSYSTEM_URL}
        aria-label={copy.ecosystemAria}
        target="_blank"
        rel="noreferrer"
        className={navItemClass(false)}
      >
        {copy.ecosystem}
      </a>
      <a
        href={GITHUB_URL}
        target="_blank"
        rel="noreferrer"
        className={navItemClass(false)}
      >
        GitHub
      </a>
    </NavShell>
  );
}
