import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  transpilePackages: ['@ratelimitkit/db', '@ratelimitkit/types'],
}

export default nextConfig
