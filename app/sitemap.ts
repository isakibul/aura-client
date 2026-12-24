import type { MetadataRoute } from "next";

const SITE_URL = process.env.AUTH_URL || "http://localhost:3000";
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081/api";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/cart`, changeFrequency: "weekly", priority: 0.4 },
  ];

  try {
    const res = await fetch(`${API_URL}/products?status=PUBLISHED&limit=100`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return staticRoutes;
    const json = (await res.json()) as {
      data?: { id: string; slug?: string | null; updatedAt?: string }[];
    };
    const productRoutes: MetadataRoute.Sitemap = (json.data || []).map((p) => ({
      url: `${SITE_URL}/products/${p.slug || p.id}`,
      lastModified: p.updatedAt ? new Date(p.updatedAt) : undefined,
      changeFrequency: "weekly",
      priority: 0.8,
    }));
    return [...staticRoutes, ...productRoutes];
  } catch {
    return staticRoutes;
  }
}
