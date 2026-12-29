import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { WorkspaceClient } from "@/app/workspace/workspace-client";
import { getAppUrl } from "@/config/env";
import { getLocale } from "@/lib/i18n";
import { getLocalizedProducts } from "@/lib/projects";
import { getSession } from "@/providers/auth/session";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return {
    title: locale === "en" ? "ZMZAI · Workspace" : "ZMZAI · 个人工作台",
  };
}

export default async function WorkspacePage() {
  const [session, locale] = await Promise.all([getSession(), getLocale()]);
  if (session.status === "unavailable") {
    const isEn = locale === "en";
    return (
      <div className="orbit">
        <section className="orbit-subhero">
          <h1>{isEn ? "We can’t verify your session right now" : "暂时无法验证登录状态"}</h1>
          <p className="orbit-subhero-lead">
            {isEn
              ? "Try opening your workspace again later. You can still browse the product directory."
              : "请稍后再试，或先浏览产品目录。"}
          </p>
          <div className="orbit-links">
            <a href="/workspace">{isEn ? "Try again" : "重试"}</a>
            <a href="/projects">{isEn ? "Product directory" : "查看产品目录"} ↗</a>
          </div>
        </section>
      </div>
    );
  }
  if (session.status === "anonymous") {
    const authUrl = process.env.NEXT_PUBLIC_AUTH_URL ?? "https://auth.zmzai.cloud";
    redirect(`${authUrl}/login?next=${encodeURIComponent(`${getAppUrl()}/workspace`)}`);
  }
  const { user } = session;
  const products = getLocalizedProducts(locale).filter((product) => product.id !== "hub");
  return (
    <WorkspaceClient
      userId={user.id}
      userName={user.name}
      products={products}
      locale={locale}
    />
  );
}
