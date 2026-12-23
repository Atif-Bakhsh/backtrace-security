import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const nextConfig: NextConfig = {
  // Only the Docker image needs the self-contained server; `next start` does not support it.
  output: process.env.BUILD_STANDALONE ? 'standalone' : undefined,
  outputFileTracingRoot: fileURLToPath(new URL('../..', import.meta.url)),
  poweredByHeader: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default createNextIntlPlugin()(nextConfig);
