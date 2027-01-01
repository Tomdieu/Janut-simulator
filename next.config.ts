import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // The app uses React 19 and server/client components. No custom webpack needed.
  reactStrictMode: true,
  poweredByHeader: false,
};

export default nextConfig;
