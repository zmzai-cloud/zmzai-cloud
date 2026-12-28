"use client";

import type { Locale } from "@/lib/i18n";

export function LogoutButton({
  userId,
  locale = "zh",
}: {
  userId: string;
  locale?: Locale;
}) {
  return (
    <button
      type="button"
      onClick={async () => {
        localStorage.removeItem(`zmzai-hub-recent:${userId}`);
        await fetch("/api/logout", { method: "POST" });
        window.location.assign("/");
      }}
      className="focus-ring text-muted underline underline-offset-4 transition-colors hover:text-accent"
    >
      {locale === "en" ? "Sign out" : "退出登录"}
    </button>
  );
}
