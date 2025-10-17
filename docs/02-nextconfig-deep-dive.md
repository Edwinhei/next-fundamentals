# Next.js 配置深度解析 - next.config.ts

> 基于 Next.js 15.5.5 官方文档

## 目录
- [配置文件类型](#配置文件类型)
- [核心配置选项](#核心配置选项)
- [高级配置实践](#高级配置实践)
- [性能优化配置](#性能优化配置)

---

## 配置文件类型

Next.js 支持三种配置文件格式：

### 1. CommonJS (next.config.js)
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
};

module.exports = nextConfig;
```

### 2. ES Modules (next.config.mjs)
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
};

export default nextConfig;
```

### 3. TypeScript (next.config.ts) ✅ 推荐
```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
};

export default nextConfig;
```

**为什么推荐 TypeScript？**
- 完整的类型提示和自动补全
- 编译时类型检查，避免配置错误
- 更好的 IDE 支持

---

## 当前项目配置分析

### 你的 [next.config.ts](../next.config.ts:1)
```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
};

export default nextConfig;
```

**现状**：使用默认配置，几乎所有选项都采用 Next.js 的默认值。

---

## 核心配置选项（60+ 选项分类）

### 一、基础配置

#### 1. `basePath` - 应用基础路径
```typescript
const nextConfig: NextConfig = {
  basePath: '/docs',  // 应用部署在子路径下
};
// 访问：https://example.com/docs
```

**使用场景**：
- 部署到 GitHub Pages 的项目子目录
- 微前端架构中的子应用

**注意事项**：
```typescript
// 链接需要自动添加 basePath
import Link from 'next/link';
<Link href="/about">About</Link>  // 实际访问 /docs/about
```

#### 2. `env` - 环境变量注入
```typescript
const nextConfig: NextConfig = {
  env: {
    CUSTOM_KEY: 'my-value',
    API_URL: process.env.API_URL,
  },
};
```

**访问方式**：
```typescript
// 在任何组件中使用
console.log(process.env.CUSTOM_KEY);  // 'my-value'
```

**⚠️ 安全警告**：这些变量会打包到客户端代码中，不要放敏感信息！

**推荐做法**：
```bash
# .env.local（服务端安全）
DATABASE_URL=postgresql://...

# 客户端变量（必须 NEXT_PUBLIC_ 前缀）
NEXT_PUBLIC_API_URL=https://api.example.com
```

#### 3. `reactStrictMode` - React 严格模式
```typescript
const nextConfig: NextConfig = {
  reactStrictMode: true,  // ✅ 强烈推荐开启
};
```

**作用**：
- 检测不安全的生命周期
- 检测过时的 API 使用
- 检测意外的副作用
- 组件会渲染两次（仅开发模式）

**实际效果**：
```typescript
useEffect(() => {
  console.log('Mounted');
  // 严格模式下会打印两次（帮助发现副作用问题）
}, []);
```

---

### 二、编译和构建配置

#### 4. `output` - 构建输出模式
```typescript
const nextConfig: NextConfig = {
  output: 'standalone',  // 独立部署包
};
```

**三种模式对比**：

| 模式 | 用途 | 输出内容 |
|------|------|---------|
| `undefined`（默认） | Vercel 部署 | 标准 `.next` 目录 |
| `'standalone'` | Docker 容器 | 最小化依赖包 |
| `'export'` | 静态网站 | 纯 HTML/CSS/JS（不支持 SSR） |

**Standalone 模式详解**：
```bash
# 构建后生成
.next/standalone/
  ├── node_modules/  # 仅包含运行时依赖
  ├── server.js      # 独立服务器
  └── .next/         # 编译产物

# Docker 部署
COPY --from=builder /app/.next/standalone ./
CMD ["node", "server.js"]
```

#### 5. `distDir` - 自定义输出目录
```typescript
const nextConfig: NextConfig = {
  distDir: 'build',  // 默认是 '.next'
};
```

**使用场景**：与其他工具集成时避免目录冲突

#### 6. `compress` - Gzip 压缩
```typescript
const nextConfig: NextConfig = {
  compress: true,  // 默认开启
};
```

**效果**：
```
未压缩：bundle.js (500KB)
Gzip：   bundle.js.gz (120KB) ⚡ -76%
```

**⚠️ 注意**：如果使用 CDN 或 Nginx，可能已经有压缩，可以关闭避免重复压缩。

---

### 三、图片优化配置

#### 7. `images` - 图片优化配置
```typescript
const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'example.com',
        port: '',
        pathname: '/images/**',
      },
    ],
    formats: ['image/avif', 'image/webp'],  // 现代格式
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60,  // 图片缓存时间（秒）
  },
};
```

**关键配置解析**：

**a) `remotePatterns` - 远程图片白名单**
```typescript
// ✅ 安全：明确允许的域名
remotePatterns: [
  {
    protocol: 'https',
    hostname: 'cdn.example.com',
    pathname: '/uploads/**',
  },
]

// ❌ 旧方式（已废弃）
domains: ['example.com']  // 不够精细
```

**b) `formats` - 图片格式优化**
```typescript
formats: ['image/avif', 'image/webp']

// 浏览器支持检测流程：
// 1. 检查是否支持 AVIF → 使用（最小体积）
// 2. 否则检查 WebP → 使用
// 3. 都不支持 → 使用原格式（JPEG/PNG）
```

**体积对比**：
```
原图（PNG）：  1000KB
WebP：        400KB  (-60%)
AVIF：        250KB  (-75%) ⚡
```

**c) `deviceSizes` 和 `imageSizes`**
```typescript
// 响应式图片尺寸
deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840]

// Next.js 会生成 srcset
<img
  srcSet="
    /image.jpg?w=640 640w,
    /image.jpg?w=750 750w,
    /image.jpg?w=828 828w,
    ...
  "
/>
```

---

### 四、路由配置

#### 8. `trailingSlash` - URL 尾部斜杠
```typescript
const nextConfig: NextConfig = {
  trailingSlash: true,
};
```

**效果对比**：
```
false（默认）：/about  → /about
true：         /about  → /about/
```

**SEO 影响**：保持一致性，避免 `/about` 和 `/about/` 被当作两个不同页面。

#### 9. `redirects` - URL 重定向
```typescript
const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: '/old-blog/:slug',
        destination: '/blog/:slug',
        permanent: true,  // 301 永久重定向
      },
      {
        source: '/docs',
        destination: '/docs/getting-started',
        permanent: false,  // 302 临时重定向
      },
    ];
  },
};
```

**高级用法**：
```typescript
// 通配符匹配
{
  source: '/blog/:slug*',  // 匹配 /blog/a/b/c
  destination: '/news/:slug*',
  permanent: true,
}

// 正则匹配
{
  source: '/post/:slug(\\d{1,})',  // 只匹配数字 ID
  destination: '/blog/:slug',
  permanent: false,
}

// 条件重定向（移动端）
{
  source: '/home',
  destination: '/mobile-home',
  has: [
    {
      type: 'header',
      key: 'user-agent',
      value: '.*(Mobile|Android|iPhone).*',
    },
  ],
  permanent: false,
}
```

#### 10. `rewrites` - URL 重写（不改变浏览器地址）
```typescript
const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'https://api.example.com/:path*',  // 代理到外部 API
      },
    ];
  },
};
```

**与 `redirects` 的区别**：
```
redirects：浏览器地址栏会变化（301/302）
rewrites：  浏览器地址栏不变（类似代理）
```

**使用场景**：
- API 代理（避免 CORS）
- A/B 测试
- 渐进式迁移（新旧系统共存）

---

### 五、TypeScript 配置

#### 11. `typescript` - TypeScript 构建选项
```typescript
const nextConfig: NextConfig = {
  typescript: {
    // ⚠️ 危险：忽略构建时的类型错误
    ignoreBuildErrors: false,  // 默认 false，保持严格

    // 自定义 tsconfig 路径
    tsconfigPath: './tsconfig.build.json',
  },
};
```

**何时使用 `ignoreBuildErrors: true`？**
- **❌ 不推荐**：会掩盖类型错误
- **✅ 可选场景**：CI/CD 中单独运行 `tsc --noEmit` 检查类型

#### 12. `experimental.typedRoutes` - 类型安全路由
```typescript
const nextConfig: NextConfig = {
  experimental: {
    typedRoutes: true,  // Next.js 15 实验性功能
  },
};
```

**效果**：
```typescript
import Link from 'next/link';

// ✅ 类型检查通过
<Link href="/blog/post-1">Blog</Link>

// ❌ TypeScript 错误：路由不存在
<Link href="/non-existent-route">Error</Link>
```

**工作原理**：
```
Next.js 扫描 app/ 目录结构
  ↓
生成 .next/types/link.d.ts
  ↓
type Route = '/blog' | '/about' | '/contact' | ...
  ↓
Link 组件的 href 参数被约束为 Route 类型
```

---

### 六、实验性功能

#### 13. `experimental.ppr` - 部分预渲染
```typescript
const nextConfig: NextConfig = {
  experimental: {
    ppr: 'incremental',  // 'incremental' | true
  },
};
```

**PPR 工作原理**：
```tsx
// app/dashboard/page.tsx
export const experimental_ppr = true;

export default async function Dashboard() {
  return (
    <>
      {/* 静态部分：构建时生成 */}
      <header>Dashboard</header>

      {/* 动态部分：请求时流式传输 */}
      <Suspense fallback={<Skeleton />}>
        <UserInfo />  {/* 服务端组件，动态数据 */}
      </Suspense>
    </>
  );
}
```

**渲染流程**：
```
1. 构建时生成静态 Shell（header）
2. 为 Suspense 创建 "hole"（占位符）
3. 请求时流式传输 UserInfo 内容
4. 客户端填充 hole
```

**优势**：
- ⚡ 首字节时间（TTFB）极快（静态内容）
- 🎯 个性化内容无需等待（并行流式传输）

#### 14. `experimental.typedEnv` - 环境变量类型
```typescript
const nextConfig: NextConfig = {
  experimental: {
    typedEnv: true,
  },
};
```

**效果**：
```typescript
// .env.local
NEXT_PUBLIC_API_URL=https://api.example.com
DATABASE_URL=postgresql://...

// Next.js 生成 .next/types/env.d.ts
interface ProcessEnv {
  NEXT_PUBLIC_API_URL: string;
  DATABASE_URL: string;
}

// 使用时有类型提示
process.env.NEXT_PUBLIC_API_URL  // ✅ string
process.env.NON_EXISTENT  // ❌ TypeScript 错误
```

---

### 七、性能优化配置

#### 15. `compiler.removeConsole` - 移除 console
```typescript
const nextConfig: NextConfig = {
  compiler: {
    removeConsole: {
      exclude: ['error', 'warn'],  // 保留 error 和 warn
    },
  },
};
```

**生产构建效果**：
```typescript
// 源代码
console.log('Debug info');    // ❌ 移除
console.error('Error!');      // ✅ 保留
console.warn('Warning!');     // ✅ 保留
```

#### 16. `swcMinify` - SWC 压缩
```typescript
const nextConfig: NextConfig = {
  swcMinify: true,  // Next.js 13+ 默认开启
};
```

**性能对比**：
```
Terser（旧方式）： 30 秒
SWC Minify：        3 秒 ⚡ 快 10 倍
```

---

### 八、Turbopack 配置（你的项目已启用）

#### 17. 开发模式 Turbopack
你的 [package.json](../package.json:6)：
```json
"scripts": {
  "dev": "next dev --turbopack",
  "build": "next build --turbopack"
}
```

**Turbopack 特性**：
- 🦀 Rust 编写，函数级缓存
- ⚡ 增量编译（仅编译变更模块）
- 🔄 并行处理（多核 CPU 利用率高）

**性能对比**（官方数据）**：
```
Webpack（大型项目首次启动）： 30 秒
Turbopack：                    1.2 秒 ⚡ 快 25 倍

热更新速度：
Webpack：  500ms
Turbopack： 10ms ⚡ 快 50 倍
```

**⚠️ 限制**：
- 不支持 Webpack 插件（仅支持 loaders）
- 生产构建为 Beta 状态（Next.js 15.5）

---

### 九、缓存配置

#### 18. `onDemandEntries` - 开发服务器内存管理
```typescript
const nextConfig: NextConfig = {
  onDemandEntries: {
    maxInactiveAge: 60 * 1000,  // 页面保持在内存中的时间
    pagesBufferLength: 5,       // 最多保留 5 个页面
  },
};
```

**作用**：防止大型项目开发时内存溢出。

---

### 十、Webpack 自定义（高级）

#### 19. `webpack` - 自定义 Webpack 配置
```typescript
const nextConfig: NextConfig = {
  webpack: (config, { buildId, dev, isServer, defaultLoaders, webpack }) => {
    // 添加自定义 loader
    config.module.rules.push({
      test: /\.md$/,
      use: 'raw-loader',
    });

    // 添加插件
    config.plugins.push(
      new webpack.DefinePlugin({
        'process.env.BUILD_ID': JSON.stringify(buildId),
      })
    );

    return config;
  },
};
```

**⚠️ 注意**：如果使用 Turbopack，这个配置会被忽略！

---

## 高级配置实践

### 实践 1：Docker 部署配置
```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',  // 生成最小依赖包
  compress: false,       // Nginx 会处理压缩
  images: {
    unoptimized: true,   // 使用外部图片服务（如 Cloudinary）
  },
};

export default nextConfig;
```

### 实践 2：静态站点导出（博客）
```typescript
const nextConfig: NextConfig = {
  output: 'export',      // 生成纯静态文件
  images: {
    unoptimized: true,   // 静态导出不支持图片优化
  },
  trailingSlash: true,   // 确保 GitHub Pages 兼容性
};
```

### 实践 3：企业级生产配置
```typescript
const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,  // 隐藏 X-Powered-By 响应头（安全）

  compiler: {
    removeConsole: {
      exclude: ['error', 'warn'],
    },
  },

  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.company.com',
      },
    ],
    minimumCacheTTL: 86400,  // 图片缓存 24 小时
  },

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
    ];
  },

  experimental: {
    typedRoutes: true,
    ppr: 'incremental',
  },
};
```

---

## 配置验证和调试

### 查看完整配置
```bash
# 运行此命令查看 Next.js 实际使用的配置
npx next info

# 输出示例：
# Operating System:
#   Platform: linux
#   Arch: x64
# Binaries:
#   Node: 20.11.0
# Relevant Packages:
#   next: 15.5.5
#   react: 19.1.0
#   typescript: 5.6.3
```

### 测试配置
```typescript
// next.config.ts
import { NextConfig } from 'next';

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: '/old',
        destination: '/new',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
```

```bash
# 启动开发服务器测试
npm run dev

# 访问 http://localhost:3000/old
# 应该自动跳转到 /new
```

---

## 常见问题

### Q1: `next.config.js` 修改后不生效？
**A**: 必须重启开发服务器（Ctrl+C 然后 `npm run dev`）

### Q2: Turbopack 和 Webpack 配置冲突？
**A**: 使用 `--turbopack` 时，`webpack` 配置会被忽略。

### Q3: 如何在配置中使用环境变量？
```typescript
const nextConfig: NextConfig = {
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || '',
};
```

### Q4: 类型提示不全怎么办？
```typescript
// 确保导入类型
import type { NextConfig } from "next";

// 使用 satisfies（TypeScript 4.9+）
const nextConfig = {
  reactStrictMode: true,
} satisfies NextConfig;
```

---

## 总结

Next.js 配置文件的设计哲学：
1. **约定优于配置**：大多数项目无需修改配置即可运行
2. **渐进式增强**：需要时才添加配置
3. **类型安全**：使用 TypeScript 配置文件获得最佳体验

**推荐配置策略**：
- 开发阶段：保持默认配置，专注业务逻辑
- 优化阶段：根据实际需求逐步启用性能优化
- 部署阶段：根据部署环境调整 `output`、`compress` 等

---

**相关文档**：
- [上一篇：TypeScript 配置深度解析](./01-tsconfig-deep-dive.md)
- [下一篇：Tailwind CSS v4 工作流](./03-tailwindcss-workflow.md)
- [Turbopack 打包系统](./05-turbopack-bundler.md)
