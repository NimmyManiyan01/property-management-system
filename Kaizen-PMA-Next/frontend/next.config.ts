import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  allowedDevOrigins: ['localhost', '127.0.0.1'],
  // Development only: keep opened pages ready instead of rebuilding them after a minute.
  onDemandEntries: { maxInactiveAge: 60 * 60 * 1000, pagesBufferLength: 30 },
  experimental: {
    // Let the page initialize through the gateway without the React debug WebSocket.
    reactDebugChannel: false,
  },
};

export default config;