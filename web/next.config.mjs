// GH_PAGES=1 switches to a static export under the /smart-scan-pos repo
// subpath, for GitHub Pages hosting. Local dev (npm run dev) is unaffected.
const isGhPages = process.env.GH_PAGES === "1";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  ...(isGhPages && {
    output: "export",
    basePath: "/smart-scan-pos",
    trailingSlash: true,
  }),
};

export default nextConfig;
