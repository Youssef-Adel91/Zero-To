/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The old track assessment is replaced by the idea gate.
  async redirects() {
    return ['/assess', '/assess/:path*'].map((source) => ({ source, destination: '/journey/gate', permanent: false }))
  },
  // Browser uploads go straight to Supabase Storage via signed upload URLs
  // (limits in lib/uploads.ts: 20 MB PDF, 7 MB images, 10 MB other), so Server
  // Actions stay at the default 1 MB body limit.
}
export default nextConfig
