/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Emit a self-contained server bundle (.next/standalone) for small Docker images.
  // Harmless for `next dev` / `next start` / Vercel — it is purely additive.
  output: 'standalone',
};

export default nextConfig;
