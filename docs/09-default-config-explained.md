# Next.js 默认配置详解

> 解答：`next.config.ts` 是空的，默认配置在哪里？

## 问题起源

你的 [next.config.ts](../next.config.ts:1-7) 确实几乎是空的：
```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */  // ← 什么都没配置！
};

export default nextConfig;
```

**那么问题来了**：Next.js 是如何工作的？默认配置在哪里？

---

## 默认配置的位置

### 1. 源码位置

默认配置定义在 **Next.js 的源码**中：
```
node_modules/next/dist/server/config-shared.js
```

### 2. 查看默认配置

运行以下命令查看完整默认配置：
```bash
# 查看默认配置源码
head -200 node_modules/next/dist/server/config-shared.js
```

**实际的默认配置**（部分）：
```javascript
const defaultConfig = Object.freeze({
  env: {},                              // 环境变量
  webpack: null,                        // Webpack 配置

  eslint: {
    ignoreDuringBuilds: false           // 默认：构建时检查 ESLint
  },

  typescript: {
    ignoreBuildErrors: false,           // 默认：构建时检查类型错误
    tsconfigPath: 'tsconfig.json'       // 默认：使用根目录的 tsconfig.json
  },

  typedRoutes: false,                   // 默认：关闭类型安全路由

  distDir: '.next',                     // 默认：输出目录为 .next
  cleanDistDir: true,                   // 默认：构建前清空 .next

  assetPrefix: '',                      // 默认：无 CDN 前缀
  basePath: '',                         // ← 默认：无子路径 ✅

  useFileSystemPublicRoutes: true,      // 默认：使用文件系统路由
  generateBuildId: () => null,          // 默认：自动生成构建 ID
  generateEtags: true,                  // 默认：生成 ETag 响应头

  compress: true,                       // 默认：启用 Gzip 压缩
  poweredByHeader: true,                // 默认：显示 X-Powered-By: Next.js

  images: {
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    formats: ['image/webp'],            // 默认：WebP 格式
    minimumCacheTTL: 60,                // 默认：缓存 60 秒
    dangerouslyAllowSVG: false,         // 默认：禁止 SVG
    contentDispositionType: 'inline',
    remotePatterns: [],                 // 默认：不允许远程图片
  },

  reactStrictMode: false,               // 默认：关闭严格模式 ⚠️
  swcMinify: true,                      // 默认：使用 SWC 压缩

  compiler: {},                         // 默认：无自定义编译器配置

  experimental: {
    // 大量实验性功能，默认都是 false
    typedRoutes: false,
    ppr: false,
    // ...
  },

  // ...还有更多
});
```

---

## 工作原理

### 配置合并流程

```
1. Next.js 启动
   ↓
2. 读取默认配置（node_modules/next/dist/server/config-shared.js）
   ↓
3. 读取你的 next.config.ts
   ↓
4. 合并配置（你的配置覆盖默认配置）
   ↓
5. 最终配置 = { ...defaultConfig, ...yourConfig }
```

**代码示例**（Next.js 内部逻辑，简化版）：
```javascript
// node_modules/next/dist/server/config.js

const defaultConfig = {
  basePath: '',           // 默认值
  compress: true,         // 默认值
  reactStrictMode: false, // 默认值
  // ...
};

// 读取用户配置
const userConfig = require('./next.config.ts').default;

// 合并配置（深度合并）
const finalConfig = Object.assign({}, defaultConfig, userConfig);

// 使用最终配置
module.exports = finalConfig;
```

---

## 实际例子

### 例子 1：你没有配置 `basePath`

**你的配置**：
```typescript
// next.config.ts
const nextConfig: NextConfig = {
  // 什么都没写
};
```

**实际生效的配置**：
```javascript
{
  basePath: '',  // ← 使用默认值（空字符串）
}

// 所以访问路径是：
// http://localhost:3000/  ✅ 直接访问根路径
```

---

### 例子 2：如果你配置了 `basePath`

**你的配置**：
```typescript
// next.config.ts
const nextConfig: NextConfig = {
  basePath: '/docs',  // ← 覆盖默认值
};
```

**实际生效的配置**：
```javascript
{
  basePath: '/docs',  // ← 使用你的配置
}

// 所以访问路径变成：
// http://localhost:3000/docs/  ✅ 需要加 /docs 前缀
```

---

## 如何查看实际生效的配置

### 方法 1：使用 `next info` 命令

```bash
npx next info
```

**输出示例**：
```
Operating System:
  Platform: linux
  Arch: x64
  Version: Linux 6.8.0-71-generic
Binaries:
  Node: 20.11.0
  npm: 10.2.4
  Yarn: N/A
  pnpm: N/A
Relevant Packages:
  next: 15.5.5
  eslint-config-next: 15.5.5
  react: 19.1.0
  react-dom: 19.1.0
  typescript: 5.6.3
Next.js Config:
  output: N/A
```

---

### 方法 2：在代码中打印配置

创建一个临时测试页面：
```typescript
// app/config-test/page.tsx
export default function ConfigTest() {
  // 这个只能在构建时看到，不能在运行时获取
  return <div>Check console during build</div>;
}
```

```typescript
// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: '/docs',  // 测试配置
};

// 在构建时打印配置
console.log('Next.js Config:', nextConfig);

export default nextConfig;
```

运行：
```bash
npm run build

# 终端输出：
# Next.js Config: { basePath: '/docs' }
```

---

### 方法 3：查看 Next.js 源码（最准确）

```bash
# 查看完整的默认配置
cat node_modules/next/dist/server/config-shared.js | grep -A 500 "const defaultConfig"
```

---

## 常见默认配置详解

### 1. `basePath` 默认值：`''`（空字符串）

**含义**：应用部署在域名的根路径

```javascript
// 默认
basePath: ''

// 访问路径
https://example.com/          ← 首页
https://example.com/about     ← 关于页面
```

**如果配置为 `/docs`**：
```javascript
basePath: '/docs'

// 访问路径
https://example.com/docs/          ← 首页
https://example.com/docs/about     ← 关于页面
https://example.com/              ← 404 错误！
```

---

### 2. `distDir` 默认值：`'.next'`

**含义**：构建输出目录

```javascript
// 默认
distDir: '.next'

// 构建后生成
.next/
  ├── static/
  ├── server/
  └── cache/
```

**如果修改为 `'build'`**：
```javascript
distDir: 'build'

// 构建后生成
build/
  ├── static/
  ├── server/
  └── cache/
```

---

### 3. `compress` 默认值：`true`

**含义**：启用 Gzip 压缩

```javascript
// 默认
compress: true

// HTTP 响应头
Content-Encoding: gzip

// 效果
原始大小：500 KB
压缩后： 120 KB ⚡ -76%
```

---

### 4. `reactStrictMode` 默认值：`false`

**⚠️ 重要**：默认是关闭的！

**建议修改为 `true`**：
```typescript
// next.config.ts
const nextConfig: NextConfig = {
  reactStrictMode: true,  // ← 强烈推荐开启
};
```

**作用**：
- 检测不安全的生命周期
- 检测过时的 API
- 帮助发现潜在问题

---

### 5. `images` 默认配置

```javascript
images: {
  deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
  imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  formats: ['image/webp'],  // 默认只有 WebP
  minimumCacheTTL: 60,
  remotePatterns: [],  // 默认不允许远程图片
}
```

**如果要使用远程图片**：
```typescript
const nextConfig: NextConfig = {
  images: {
    remotePatterns: [  // ← 必须配置
      {
        protocol: 'https',
        hostname: 'example.com',
      },
    ],
  },
};
```

---

## 为什么文档中有示例配置？

### 文档中的示例是"可选配置"

文档中的例子（如 `basePath: '/docs'`）并不是默认值，而是**可选的配置示例**，用来说明：
- ✅ 这个选项可以配置
- ✅ 配置后的效果
- ✅ 使用场景

**示例理解**：
```typescript
// 文档示例（教学用途）
const nextConfig: NextConfig = {
  basePath: '/docs',  // ← 这不是默认值，是教你怎么配置
};

// 实际默认值（Next.js 源码）
{
  basePath: '',  // ← 这才是默认值
}
```

---

## 实战：查看你的项目实际配置

### 步骤 1：创建测试脚本

```typescript
// scripts/show-config.js
const nextConfig = require('../next.config.ts').default;

console.log('=== 你的配置 ===');
console.log(JSON.stringify(nextConfig, null, 2));

console.log('\n=== 默认配置示例 ===');
console.log('basePath 默认值: ""（空字符串）');
console.log('distDir 默认值: ".next"');
console.log('compress 默认值: true');
console.log('reactStrictMode 默认值: false');
```

### 步骤 2：运行脚本

```bash
node scripts/show-config.js
```

---

## 总结

### 关键要点

1. **默认配置在 Next.js 源码中**
   - 位置：`node_modules/next/dist/server/config-shared.js`
   - 你的 `next.config.ts` 为空时，使用默认配置

2. **配置合并规则**
   ```javascript
   最终配置 = { ...默认配置, ...你的配置 }
   ```

3. **文档中的示例 ≠ 默认值**
   - 文档示例是教你**如何配置**
   - 默认值在**源码中定义**

4. **常见默认值**
   ```javascript
   {
     basePath: '',           // 根路径
     distDir: '.next',       // 输出目录
     compress: true,         // 启用压缩
     reactStrictMode: false, // ⚠️ 默认关闭
     swcMinify: true,        // 使用 SWC 压缩
   }
   ```

---

### 推荐配置（覆盖部分默认值）

```typescript
// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 开启 React 严格模式（默认是 false）
  reactStrictMode: true,  // ✅ 推荐开启

  // 隐藏 X-Powered-By 响应头（默认是 true）
  poweredByHeader: false,  // ✅ 安全考虑

  // 图片优化（默认只支持 WebP）
  images: {
    formats: ['image/avif', 'image/webp'],  // ✅ 添加 AVIF
  },

  // 实验性功能（默认是 false）
  experimental: {
    typedRoutes: true,  // ✅ 类型安全路由
  },
};

export default nextConfig;
```

---

### 如何查看默认配置

**方法 1**：查看源码
```bash
cat node_modules/next/dist/server/config-shared.js | less
```

**方法 2**：查看类型定义
```bash
cat node_modules/next/dist/server/config-shared.d.ts
```

**方法 3**：运行构建时查看
```bash
npm run build  # 查看终端输出
```

---

**相关文档**：
- [上一篇：Next.js 配置详解](./02-nextconfig-deep-dive.md)
- [返回目录](./README.md)
- [Next.js 官方配置文档](https://nextjs.org/docs/app/api-reference/next-config-js)
