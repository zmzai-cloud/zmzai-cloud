"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n";

export function LogoutButton({
  userId,
  locale = "zh",
}: {
  userId: string;
  locale?: Locale;
}) {
  const [failed, setFailed] = useState(false);
  const isEn = locale === "en";
  return (
    <button
      type="button"
      onClick={async () => {
        const response = await fetch("/api/logout", { method: "POST" }).catch((error) => {
          if (!(error instanceof TypeError)) throw error;
          return null;
        });
        if (!response?.ok) {
          setFailed(true);
          return;
        }
        try {
          localStorage.removeItem(`zmzai-hub-recent:${userId}`);
        } finally {
          window.location.assign("/");
        }
      }}
      className="orbit-pill-btn"
    >
      {failed
        ? (isEn ? "Sign-out failed. Retry" : "退出失败，点击重试")
        : (isEn ? "Sign out" : "退出登录")}
    </button>
  );
}
