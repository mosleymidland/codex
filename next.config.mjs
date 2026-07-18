/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // better-sqlite3 is a native module; keep it external to the server bundle so
  // Next does not try to bundle the prebuilt binary.
  serverExternalPackages: ["better-sqlite3"],
  eslint: {
    // Linting is run explicitly via `npm run lint`; do not fail the build twice.
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
