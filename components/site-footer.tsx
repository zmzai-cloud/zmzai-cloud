import Link from "next/link";
import { Logo } from "@zmzai/theme";
import type { Locale } from "@/lib/i18n";

export function SiteFooter({ locale = "zh" }: { locale?: Locale }) {
  const isEn = locale === "en";
  const blogHref = isEn
    ? "https://blog.zmzai.cloud/en"
    : "https://blog.zmzai.cloud/blog";

  return (
    <footer className="orbit-footer">
      <div className="orbit-footer-inner">
        <div className="orbit-footer-brand">
          <Logo size={32} />
          <p className="orbit-footer-meta">
            zmzai.cloud
            <br />
            {isEn
              ? "Local-first open-source AI tools"
              : "ZMZAI · 本地优先的开源 AI 工具"}
          </p>
        </div>
        <div className="orbit-footer-right">
          <nav className="orbit-footer-nav" aria-label={isEn ? "Footer links" : "页脚导航"}>
            <Link href="/projects">{isEn ? "Directory" : "产品目录"}</Link>
            <Link href="/about">{isEn ? "About" : "关于"}</Link>
            <a href={blogHref} target="_blank" rel="noreferrer">
              {isEn ? "Blog" : "博客"} ↗
            </a>
            <a
              href="https://github.com/zmzai-cloud"
              target="_blank"
              rel="noreferrer"
            >
              GitHub ↗
            </a>
          </nav>
          <p className="orbit-footer-meta">
            Apache-2.0 · {new Date().getFullYear()}
          </p>
        </div>
      </div>
    </footer>
  );
}
