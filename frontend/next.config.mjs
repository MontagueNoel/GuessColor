/** @type {import('next').NextConfig} */
const isProd = process.env.NODE_ENV === 'production';
const rawBasePath = process.env.BASE_PATH ? process.env.BASE_PATH.trim() : '';

// Normalize to "/repo" (no trailing slash). Empty string when not needed.
const computedBasePath = isProd && rawBasePath
  ? (rawBasePath.startsWith('/') ? rawBasePath.replace(/\/+$/, '') : `/${rawBasePath.replace(/\/+$/, '')}`)
  : '';

const nextConfig = {
  reactStrictMode: false,
  experimental: {
    externalDir: true,
  },
  output: 'export',
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
  // Only set basePath/assetPrefix in production when a non-empty BASE_PATH is provided
  ...(computedBasePath
    ? {
        basePath: computedBasePath,
        assetPrefix: computedBasePath,
      }
    : {}),
};

export default nextConfig;


