# Next.js 实践指南和调试技巧

> 实际开发中的技巧、工具和问题解决方案

## 目录
- [开发环境设置](#开发环境设置)
- [调试技巧](#调试技巧)
- [性能分析](#性能分析)
- [常见问题排查](#常见问题排查)
- [实战练习](#实战练习)

---

## 开发环境设置

### VSCode 扩展推荐

**必装扩展**：
1. **ES7+ React/Redux/React-Native snippets**
   - 快捷代码片段（`rafce` → 创建组件）

2. **Tailwind CSS IntelliSense**
   - 类名自动补全和预览

3. **TypeScript Error Translator**
   - 将复杂的 TS 错误翻译为易懂的语言

4. **Next.js snippets**
   - Next.js 特有代码片段

---

### 项目脚本说明

[package.json](../package.json:5-10)：
```json
{
  "scripts": {
    "dev": "next dev --turbopack",       // 开发模式
    "build": "next build --turbopack",   // 生产构建
    "start": "next start",               // 启动生产服务器
    "lint": "eslint"                     // 代码检查
  }
}
```

**实际使用**：
```bash
# 开发（热更新）
npm run dev

# 构建（检查生产问题）
npm run build

# 本地预览生产版本
npm run build && npm start

# 代码检查
npm run lint
```

---

## 调试技巧

### 1. 查看编译后的代码

**开发模式**：
```bash
# 启动开发服务器
npm run dev

# 浏览器打开 DevTools → Sources
# 查找：webpack:// 或 turbopack://
#   ├── app/
#   │   ├── page.tsx  ← 你的源代码（有 Source Map）
#   └── node_modules/

# 可以直接在源代码中打断点
```

---

### 2. 查看 Server Components 数据流

**React DevTools**：
```bash
# 安装 React DevTools 浏览器扩展

# 打开 DevTools → ⚛️ Components 标签
# 查看组件树：
#   ○ Server Component（无 hooks）
#   ● Client Component（有 hooks）

# 点击组件查看 props 数据流
```

---

### 3. 网络请求调试

**查看 RSC Payload**：
```bash
# 浏览器 DevTools → Network
# 筛选：Fetch/XHR
# 找到带有 _rsc 参数的请求

# 示例：
GET /?_rsc=abc123
Response:
  M1:{"id":"./Image.js","name":"default"}
  J0:["$","div",null,{"children":"..."}]

# 这是 Server Components 的序列化数据
```

---

### 4. 查看构建产物

**分析 Bundle 大小**：
```bash
# 安装分析工具
npm install --save-dev @next/bundle-analyzer

# next.config.ts
import bundleAnalyzer from '@next/bundle-analyzer';

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});

export default withBundleAnalyzer(nextConfig);

# 运行分析
ANALYZE=true npm run build

# 自动打开浏览器，显示可视化报告
```

**输出示例**：
```
┌─────────────────────────────────────┐
│  Bundle Size Visualization          │
├─────────────────────────────────────┤
│  [app-layout.js - 52KB]             │
│    ├─ react (30KB)                  │
│    ├─ react-dom (15KB)              │
│    └─ next/font (7KB)               │
│                                     │
│  [app-page.js - 5.2KB]              │
│    └─ page component (5.2KB)        │
└─────────────────────────────────────┘
```

---

## 性能分析

### 1. Lighthouse 分析

```bash
# 构建生产版本
npm run build
npm start

# 浏览器打开 DevTools → Lighthouse
# 选择：
#   ☑ Performance
#   ☑ Best Practices
#   ☑ SEO

# 点击"Analyze page load"

# 查看报告：
#   - First Contentful Paint (FCP)
#   - Largest Contentful Paint (LCP)
#   - Time to Interactive (TTI)
```

**目标分数**：
- Performance: > 90 ⚡
- Best Practices: > 95
- SEO: > 95

---

### 2. Next.js Analytics

```bash
# 安装（如果使用 Vercel）
npm install @vercel/analytics

# app/layout.tsx
import { Analytics } from '@vercel/analytics/react';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />  {/* 自动追踪 Core Web Vitals */}
      </body>
    </html>
  );
}

# 部署到 Vercel 后查看实时分析
```

---

### 3. 性能监控（本地）

```typescript
// app/components/PerformanceMonitor.tsx
'use client'

import { useEffect } from 'react';

export default function PerformanceMonitor() {
  useEffect(() => {
    // 监控 Core Web Vitals
    if (typeof window !== 'undefined' && 'PerformanceObserver' in window) {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          console.log(`${entry.name}: ${entry.startTime}ms`);
        }
      });

      observer.observe({ entryTypes: ['navigation', 'paint', 'largest-contentful-paint'] });
    }
  }, []);

  return null;
}
```

---

## 常见问题排查

### 问题 1：热更新不工作

**症状**：修改文件后浏览器不自动刷新

**排查步骤**：
```bash
# 1. 检查文件是否在监听范围内
# 确保文件在 src/ 或 app/ 目录下

# 2. 重启开发服务器
Ctrl+C
npm run dev

# 3. 清空缓存
rm -rf .next
npm run dev

# 4. 检查是否有语法错误
# 查看终端输出，修复错误
```

---

### 问题 2：类型错误但构建成功

**症状**：VSCode 报红，但 `npm run build` 成功

**原因**：TypeScript 类型检查与构建分离

**解决**：
```bash
# 手动运行类型检查
npx tsc --noEmit

# 查看详细错误
# 修复所有类型错误

# 确保构建时检查类型
# next.config.ts
{
  typescript: {
    ignoreBuildErrors: false,  // ✅ 保持 false
  }
}
```

---

### 问题 3：Tailwind 类名不生效

**症状**：CSS 类名不显示样式

**排查步骤**：
```bash
# 1. 确认 globals.css 导入
# app/layout.tsx
import './globals.css';  // ✅ 必须导入

# 2. 检查 postcss.config.mjs
const config = {
  plugins: ["@tailwindcss/postcss"],  // ✅ 正确
};

# 3. 重启开发服务器
Ctrl+C
npm run dev

# 4. 检查类名拼写
className="bg-blue-500"  // ✅ 正确
className="bg-blue500"   // ❌ 错误（缺少 -）
```

---

### 问题 4：图片加载失败

**症状**：`<Image>` 组件显示错误

**排查步骤**：
```typescript
// 1. 检查图片路径
<Image src="/next.svg" ... />  // ✅ public/next.svg

// 2. 确认图片在 public/ 目录
ls public/
# 应该看到：next.svg, vercel.svg 等

// 3. 检查图片尺寸
<Image
  src="/next.svg"
  width={180}   // ✅ 必须指定
  height={38}   // ✅ 必须指定
  alt="Logo"    // ✅ 必须指定（可访问性）
/>

// 4. 远程图片需要配置
// next.config.ts
{
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'example.com',
      },
    ],
  }
}
```

---

### 问题 5：环境变量未定义

**症状**：`process.env.NEXT_PUBLIC_API_URL` 为 `undefined`

**解决**：
```bash
# 1. 创建 .env.local 文件
# .env.local
NEXT_PUBLIC_API_URL=https://api.example.com

# 2. 确保前缀正确
NEXT_PUBLIC_*  # ✅ 客户端可用
DATABASE_URL   # ✅ 仅服务端可用（Server Components）

# 3. 重启开发服务器（必须）
Ctrl+C
npm run dev

# 4. 验证
console.log(process.env.NEXT_PUBLIC_API_URL);
```

---

## 实战练习

### 练习 1：创建交互式计数器

**目标**：理解 Server Components 和 Client Components

```typescript
// app/counter-demo/page.tsx（Server Component）
import Counter from './Counter';

export default function CounterDemo() {
  return (
    <div>
      <h1>Counter Demo</h1>
      <Counter />  {/* Client Component */}
    </div>
  );
}
```

```typescript
// app/counter-demo/Counter.tsx（Client Component）
'use client'

import { useState } from 'react';

export default function Counter() {
  const [count, setCount] = useState(0);

  return (
    <div className="p-4">
      <p className="text-2xl mb-4">Count: {count}</p>
      <button
        onClick={() => setCount(count + 1)}
        className="bg-blue-500 text-white px-4 py-2 rounded"
      >
        Increment
      </button>
    </div>
  );
}
```

**测试**：
```bash
npm run dev
# 访问 http://localhost:3000/counter-demo
# 点击按钮验证功能
```

---

### 练习 2：数据获取（Server Component）

**目标**：服务端数据获取和渲染

```typescript
// app/posts/page.tsx（Server Component）
async function getPosts() {
  const res = await fetch('https://jsonplaceholder.typicode.com/posts');
  return res.json();
}

export default async function PostsPage() {
  const posts = await getPosts();

  return (
    <div className="p-8">
      <h1 className="text-3xl mb-4">Posts</h1>
      <ul className="space-y-4">
        {posts.slice(0, 10).map((post: any) => (
          <li key={post.id} className="border p-4 rounded">
            <h2 className="font-bold">{post.title}</h2>
            <p className="text-gray-600">{post.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

**测试**：
```bash
npm run dev
# 访问 http://localhost:3000/posts
# 查看 DevTools → Network，确认数据在服务端获取
```

---

### 练习 3：构建产物分析

**目标**：理解代码分割和优化

```bash
# 1. 构建项目
npm run build

# 2. 查看输出
Route (app)                  Size     First Load JS
┌ ○ /                        5.2 kB         95 kB
├ ○ /counter-demo            2.1 kB         92 kB
└ ○ /posts                   3.5 kB         94 kB

# 3. 分析：
# - 每个路由独立打包
# - 共享代码（React）被提取
# - 页面代码很小（仅页面逻辑）

# 4. 查看 .next 目录
ls -lh .next/static/chunks/app/
```

---

### 练习 4：添加暗色模式

**目标**：使用 Tailwind CSS 和 Client Component

```typescript
// app/components/ThemeToggle.tsx
'use client'

import { useState, useEffect } from 'react';

export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const theme = localStorage.getItem('theme') || 'light';
    setIsDark(theme === 'dark');
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, []);

  const toggleTheme = () => {
    const newTheme = isDark ? 'light' : 'dark';
    setIsDark(!isDark);
    localStorage.setItem('theme', newTheme);
    document.documentElement.classList.toggle('dark', !isDark);
  };

  return (
    <button
      onClick={toggleTheme}
      className="fixed top-4 right-4 p-2 bg-gray-200 dark:bg-gray-800 rounded"
    >
      {isDark ? '☀️' : '🌙'}
    </button>
  );
}
```

```typescript
// app/layout.tsx
import ThemeToggle from './components/ThemeToggle';

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="light">  {/* 默认主题 */}
      <body>
        <ThemeToggle />
        {children}
      </body>
    </html>
  );
}
```

---

## 最佳实践清单

### 性能优化
- ✅ 优先使用 Server Components
- ✅ 使用 `next/image` 优化图片
- ✅ 使用 `next/font` 优化字体
- ✅ 动态导入大型组件（`dynamic()`）
- ✅ 启用 Turbopack（`--turbopack`）

### 代码质量
- ✅ 保持 `strict: true`（TypeScript）
- ✅ 运行 `npm run lint` 检查代码
- ✅ 使用 ESLint 规则（`eslint-config-next`）
- ✅ 提交前运行 `npm run build` 测试

### 安全性
- ✅ 环境变量使用正确前缀
  - `NEXT_PUBLIC_*` ← 客户端可见
  - 其他 ← 仅服务端
- ✅ 敏感数据仅在 Server Components 中处理
- ✅ 使用 `next.config.ts` 配置安全头部

---

## 调试命令速查表

```bash
# 开发相关
npm run dev                       # 启动开发服务器
npm run dev -- --port 3001        # 自定义端口
TURBOPACK_VERBOSE=1 npm run dev   # 详细日志

# 构建相关
npm run build                     # 生产构建
npm run build -- --debug          # 调试构建
ANALYZE=true npm run build        # Bundle 分析

# 类型检查
npx tsc --noEmit                  # 类型检查
npx tsc --showConfig              # 查看 TS 配置

# 清理缓存
rm -rf .next                      # 清空构建缓存
rm -rf node_modules/.cache        # 清空 NPM 缓存

# 查看信息
npx next info                     # Next.js 环境信息
npx next build --profile          # 性能分析
```

---

## 总结

**开发流程**：
```
1. 创建功能（优先 Server Components）
2. 添加交互（必要时使用 Client Components）
3. 测试（npm run dev）
4. 类型检查（npx tsc --noEmit）
5. 构建验证（npm run build）
6. 性能分析（Lighthouse）
7. 部署
```

**调试流程**：
```
1. 检查终端错误信息
2. 查看浏览器 DevTools Console
3. 使用 React DevTools 检查组件
4. 检查 Network 请求
5. 清空缓存重试
6. 查阅官方文档
```

---

**恭喜！你已完成 Next.js 基础原理的深度学习！** 🎉

**相关文档**：
- [返回目录](./README.md)
- [TypeScript 配置](./01-tsconfig-deep-dive.md)
- [渲染机制](./07-rendering-deep-dive.md)
