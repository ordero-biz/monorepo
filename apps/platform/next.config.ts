import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@ordero/ui', '@ordero/localization'],
  typescript: {
    tsconfigPath: 'tsconfig.next.json',
  },
  turbopack: {
    root: path.join(__dirname, '../..'),
  },
};

export default nextConfig;
