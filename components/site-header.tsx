"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Logo, Button, NavShell, navItemClass } from "@zmzai/theme";

const AUTH_URL = process.env.NEXT_PUBLIC_AUTH_URL ?? "https://auth.zmzai.cloud";

const ECOSYSTEM_URL = "https://github.com/Ulanxx#ulanxx-生态";
const GITHUB_URL = "https://github.com/zmzai-cloud";

/** 工作台地址基于当前 origin，本地开发时不会误跳到生产环境 */
function workspaceUrl(): string {
  return `${window.location.origin}/workspace`;
}

/**
 * SiteHeader — open-design.ai 式吸顶导航（theme NavShell）：
 * 顶部时全宽贴边，滚动 >16px 后收缩为浮动胶囊（圆角 + 阴影 + 四周留白）。
 * 滚动监听与形态切换由 theme NavShell 内部实现。
 */
export function SiteHeader({ isAuthenticated = false }: { isAuthenticated?: boolean }) {
  const pathname = usePathname() ?? "/";

  if (pathname === "/") {
    return (
      <header className="orbit-nav">
        <a className="orbit-brand" href="/"><Logo size={36}/>ZMZAI</a>
        <nav aria-label="主导航">
          <a href="#products">产品</a><a href="#workflow">工作流</a><a href="#faq">常见问题</a>
          <a href="/projects">项目</a><a href={ECOSYSTEM_URL} aria-label="Ulanxx 生态">生态 ↗</a>
          <a href={GITHUB_URL}>GitHub ↗</a>
        </nav>
        <button onClick={() => window.location.assign(isAuthenticated ? workspaceUrl() :
          `${AUTH_URL}/login?next=${encodeURIComponent(workspaceUrl())}`)}>
          {isAuthenticated ? "进入工作台" : "登录"}　↗
        </button>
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
        isAuthenticated ? (
          <Button
            type="button"
            className="bg-ink text-paper hover:bg-ink/85"
            onClick={() => {
              window.location.assign(workspaceUrl());
            }}
          >
            进入工作台
          </Button>
        ) : (
          <Button
            type="button"
            className="bg-ink text-paper hover:bg-ink/85"
            onClick={() => {
              window.location.assign(
                `${AUTH_URL}/login?next=${encodeURIComponent(workspaceUrl())}`
              );
            }}
          >
            登录
          </Button>
        )
      }
    >
      {[
        { label: "产品", href: "/#products" },
        { label: "工作流", href: "/#workflow" },
        { label: "常见问题", href: "/#faq" },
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
        项目
      </Link>
      <a
        href={ECOSYSTEM_URL}
        aria-label="Ulanxx 生态"
        target="_blank"
        rel="noreferrer"
        className={navItemClass(false)}
      >
        生态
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
