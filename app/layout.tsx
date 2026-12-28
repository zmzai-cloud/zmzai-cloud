import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./portal.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { getLocale } from "@/lib/i18n";
import { getCurrentUser } from "@/providers/auth/session";

// 依赖 session 与语言 cookie，必须每次动态渲染，避免缓存错误状态
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const isEn = locale === "en";
  const title = isEn ? "ZMZAI · Local-First Open-Source AI Tools" : "ZMZAI · 知末智云";
  const description = isEn
    ? "Local-first, open-source AI tools: Zheye for source-checked Markdown notes, ZMZAI Code for local repo editing and tests, plus Memory, Relay, and Sandbox."
    : "本地优先的开源 AI 工具：用折页 Zheye 管理可核对出处的知识库，用 ZMZAI Code 在本地修改和验证代码，配合 Memory、Relay 与 Sandbox。";

  return {
    metadataBase: new URL("https://zmzai.cloud"),
    title,
    description,
    alternates: {
      canonical: "/",
    },
    openGraph: {
      title,
      description,
      url: "https://zmzai.cloud",
      siteName: isEn ? "ZMZAI" : "ZMZAI · 知末智云",
      type: "website",
      locale: isEn ? "en_US" : "zh_CN",
      images: ["/icon.png"],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/icon.png"],
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#101013",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, locale] = await Promise.all([getCurrentUser(), getLocale()]);
  return (
    <html lang={locale === "en" ? "en" : "zh-CN"}>
      <body>
        <SiteHeader isAuthenticated={Boolean(user)} locale={locale} />
        <main className="page-shell py-16">{children}</main>
        <SiteFooter locale={locale} />
      </body>
    </html>
  );
}
