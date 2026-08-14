export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: "https://bakbakchat.vercel.app/sitemap.xml",
  };
}