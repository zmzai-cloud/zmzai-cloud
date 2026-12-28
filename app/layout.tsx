import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./portal.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { getCurrentUser } from "@/providers/auth/session";

// 依赖 session cookie，必须每次动态渲染，避免缓存未登录状态的页面
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL("https://zmzai.cloud"),
  title: "ZMZAI · 知末智云",
  description: "用 WorkOS 整理想法、研究问题和执行任务，用 ZMZAI Code 在本地修改和验证代码。",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "ZMZAI · 知末智云",
    description: "用 WorkOS 整理想法、研究问题和执行任务，用 ZMZAI Code 在本地修改和验证代码。",
    url: "https://zmzai.cloud",
    siteName: "ZMZAI · 知末智云",
    type: "website",
    images: ["/icon.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "ZMZAI · 知末智云",
    description: "用 WorkOS 整理想法、研究问题和执行任务，用 ZMZAI Code 在本地修改和验证代码。",
    images: ["/icon.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#101013",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  return (
    <html lang="zh-CN">
      <body>
        <SiteHeader isAuthenticated={Boolean(user)} />
        <main className="page-shell py-16">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
