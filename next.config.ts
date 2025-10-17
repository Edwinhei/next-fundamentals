import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // basePath: '/docs',  // 应用部署在 /docs 子路径下（已注释，恢复默认）

  // API 代理配置（演示用）
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'https://jsonplaceholder.typicode.com/:path*',
      },
    ];
  },

  // 启用 PPR（部分预渲染 - 实验性功能）
  // ⚠️ 需要 Next.js canary 版本，稳定版不支持
  // experimental: {
  //   ppr: 'incremental',
  // },
};

export default nextConfig;
