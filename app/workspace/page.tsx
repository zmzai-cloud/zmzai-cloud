import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { WorkspaceClient } from "@/app/workspace/workspace-client";
import { getServerEnv } from "@/config/env";
import { getLocale } from "@/lib/i18n";
import { getLocalizedProducts } from "@/lib/projects";
import { getCurrentUser } from "@/providers/auth/session";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return {
    title: locale === "en" ? "ZMZAI · Workspace" : "ZMZAI · 个人工作台",
  };
}

export default async function WorkspacePage() {
  const [user, locale] = await Promise.all([getCurrentUser(), getLocale()]);
  if (!user) {
    const env = getServerEnv();
    const authUrl = process.env.NEXT_PUBLIC_AUTH_URL ?? "https://auth.zmzai.cloud";
    redirect(`${authUrl}/login?next=${encodeURIComponent(`${env.APP_URL}/workspace`)}`);
  }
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
