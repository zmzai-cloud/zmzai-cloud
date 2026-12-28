import type { MetadataRoute } from "next";

// 生成 zmzai.cloud 公开页面站点地图
export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://zmzai.cloud";
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${base}/projects`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
  ];
}
