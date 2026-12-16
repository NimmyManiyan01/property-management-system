import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  allowedDevOrigins: ['localhost', '127.0.0.1'],
  experimental: {
    // Let the page initialize through the gateway without the React debug WebSocket.
    reactDebugChannel: false,
  },
};

export default config;