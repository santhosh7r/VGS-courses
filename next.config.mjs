/** @type {import('next').NextConfig} */
const nextConfig = {
  // One sign-in page for everyone; the old company login address redirects.
  async redirects() {
    return [
      { source: '/company/login', destination: '/auth/login', permanent: true },
      // No self sign-up: the team creates every account and shares a sign-in link.
      { source: '/auth/sign-up', destination: '/auth/login', permanent: false },
      { source: '/auth/sign-up-success', destination: '/auth/login', permanent: false },
    ]
  },
  // Hide the floating Next.js dev badge (it overlaps page content while reviewing).
  devIndicators: false,
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig
