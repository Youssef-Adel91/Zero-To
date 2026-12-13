/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    // Server actions default to a 1 MB body. Uploads go up to 10 MB
    // (UPLOAD_MAX_KB in lib/uploads.ts) plus the multipart envelope.
    serverActions: { bodySizeLimit: '11mb' },
  },
}
export default nextConfig
