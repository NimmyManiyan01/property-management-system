import type { NextConfig } from 'next';

const backend = process.env.KAIZEN_API_ORIGIN || 'http://127.0.0.1:8081';

const config: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  async rewrites() {
    return [{ source: '/api/:path*', destination: backend + '/api/:path*' }];
  },
};
export default config;
