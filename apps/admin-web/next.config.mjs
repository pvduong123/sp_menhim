/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@workspace/shared-types', '@workspace/ui'],
};

export default nextConfig;
