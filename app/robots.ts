import type { MetadataRoute } from "next";

// 生成 zmzai.cloud 搜索引擎爬虫抓取规则
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/workspace", "/api"],
      },
    ],
    sitemap: "https://zmzai.cloud/sitemap.xml",
  };
}
