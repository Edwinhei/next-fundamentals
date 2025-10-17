# Turbopack 打包系统深度解析

> 基于 Next.js 15.5.5（Turbopack 稳定版 + 生产构建 Beta）

## 目录
- [Turbopack 简介](#turbopack-简介)
- [核心架构](#核心架构)
- [增量编译原理](#增量编译原理)
- [与 Webpack 对比](#与-webpack-对比)
- [实际应用](#实际应用)

---

## Turbopack 简介

### 基本信息

**Turbopack** 是 Vercel 开发的下一代打包工具：
- **语言**：Rust 编写（12.3% 的 Next.js 代码库）
- **定位**：Webpack 的继任者
- **状态**：
  - ✅ 开发模式：稳定（v15.0.0+）
  - 🧪 生产构建：Beta（v15.5.0+）

### 你的项目配置

[package.json](../package.json:6-7)：
```json
{
  "scripts": {
    "dev": "next dev --turbopack",
    "build": "next build --turbopack"
  }
}
```

**已启用 Turbopack** ✅ 用于开发和构建

---

## 核心架构

### 统一图（Unified Graph）

Turbopack 的核心是一个**增量计算图**：

```
┌─────────────────────────────────────────────────────────────┐
│                      统一图（Unified Graph）                  │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  [文件节点]                                                  │
│     │                                                       │
│     ├─ src/app/page.tsx ────────┐                          │
│     ├─ src/app/layout.tsx ──────┼──→ [转换节点]             │
│     └─ src/app/globals.css ─────┘      │                   │
│                                        ↓                    │
│                                   [编译/处理]                │
│                                        │                    │
│                                        ↓                    │
│                              [依赖关系分析]                  │
│                                        │                    │
│                                        ↓                    │
│  [输出节点]                                                  │
│     ├─ 开发服务器（内存中）                                   │
│     ├─ 浏览器 Bundle                                        │
│     └─ 服务端 Bundle                                        │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**关键特性**：
1. **函数级缓存**：每个转换步骤独立缓存
2. **增量更新**：仅重计算变更的节点
3. **多环境支持**：同一图支持开发/生产/SSR

---

### 懒加载打包（Lazy Bundling）

**传统打包器（Webpack）**：
```
启动时：
  编译整个应用 → 生成所有 Bundles → 启动服务器
  ⏱️ 大型项目：30+ 秒
```

**Turbopack 懒加载**：
```
启动时：
  仅启动开发服务器 → 等待请求
  ⏱️ 任何项目：< 1 秒 ⚡

访问 /page-1 时：
  仅编译 page-1 及其依赖 → 流式返回
  ⏱️ 首次：200ms
  ⏱️ 后续（缓存）：10ms ⚡
```

**实际效果**：
```bash
# 启动开发服务器
npm run dev

# 输出（极快启动）
▲ Next.js 15.5.5
- Local:        http://localhost:3000
- Turbopack:    enabled

✓ Ready in 324ms  ⚡
```

---

### 函数级缓存

**传统文件级缓存**：
```
修改 Button.tsx 中的一行代码
  → 整个文件重新编译
  → 所有导入该文件的模块失效
  → 级联重新编译
```

**Turbopack 函数级缓存**：
```rust
// Turbopack 内部缓存结构（简化）
struct Cache {
    // 键：(文件路径, 转换函数, 输入参数)
    // 值：转换结果
    map: HashMap<(String, FnId, Params), Result>,
}

// 示例
cache.get((
    "src/app/page.tsx",
    "transform_jsx",
    params { target: "esnext" }
)) → 返回缓存的 JSX 转换结果 ⚡
```

**优势**：
```
修改 Button.tsx：
  1. Turbopack 检查缓存：
     - parse_file("Button.tsx") → 缓存失效 ❌
     - transform_jsx(...) → 缓存失效 ❌
     - optimize_code(...) → 使用缓存 ✅

  2. 仅重新执行失效的步骤
  3. 其他文件完全不受影响

结果：热更新时间 < 50ms ⚡
```

---

## 增量编译原理

### 依赖图追踪

```typescript
// src/app/page.tsx
import { Button } from '@/components/Button';  // 依赖 1
import './globals.css';                        // 依赖 2

export default function Home() {
  return <Button>Click</Button>;
}
```

**Turbopack 构建的依赖图**：
```
src/app/page.tsx
  ├─ @/components/Button.tsx
  │   ├─ react (node_modules)
  │   └─ ./Button.css
  └─ ./globals.css
      └─ tailwindcss (PostCSS 处理)
```

**变更传播**：
```
修改 Button.css
  ↓
Turbopack 查找依赖图
  ↓
找到 Button.tsx 导入了 Button.css
  ↓
找到 page.tsx 导入了 Button.tsx
  ↓
重新编译这条依赖链（仅这条）⚡
  ↓
通知浏览器热更新（HMR）
```

---

### 并行处理

**Rust 并行能力**：
```rust
// Turbopack 内部（简化）
use rayon::prelude::*;

fn compile_modules(modules: Vec<Module>) -> Vec<CompiledModule> {
    modules.par_iter()  // 并行迭代
        .map(|module| {
            compile(module)  // 每个模块独立编译
        })
        .collect()
}

// 8 核 CPU → 同时编译 8 个模块 ⚡
```

**实际效果**（100 个模块）：
```
单线程（Webpack）：
  100 个模块 × 50ms = 5000ms

多线程（Turbopack，8 核）：
  100 个模块 ÷ 8 核 × 50ms = 625ms ⚡ 快 8 倍
```

---

## 与 Webpack 对比

### 性能对比（官方数据）

| 场景 | Webpack | Turbopack | 提升 |
|------|---------|-----------|------|
| 冷启动（大型项目）| 30 秒 | 1.2 秒 | **25x** ⚡ |
| 热更新（HMR）| 500ms | 10ms | **50x** ⚡ |
| 大型项目构建 | 10 分钟 | 2 分钟 | **5x** ⚡ |

### 功能对比

| 特性 | Webpack 5 | Turbopack |
|------|-----------|-----------|
| 插件系统 | ✅ 丰富生态 | ⚠️ 有限支持 |
| Loader | ✅ 完整支持 | ✅ 支持（兼容层）|
| Tree Shaking | ✅ | ✅ |
| Code Splitting | ✅ | ✅ |
| HMR | ✅ | ✅ 更快 |
| 生产构建 | ✅ 成熟 | 🧪 Beta |
| 编译速度 | 慢 | ⚡ 极快 |

---

### 配置对比

**Webpack 配置**（复杂）：
```javascript
// next.config.js (Webpack)
module.exports = {
  webpack: (config, { dev, isServer }) => {
    config.module.rules.push({
      test: /\.svg$/,
      use: ['@svgr/webpack'],
    });

    config.plugins.push(new SomePlugin());

    if (dev) {
      config.devtool = 'cheap-module-source-map';
    }

    return config;
  },
};
```

**Turbopack 配置**（自动）：
```typescript
// next.config.ts (Turbopack)
const nextConfig: NextConfig = {
  // 几乎无需配置，自动优化 ✅
};

export default nextConfig;
```

---

### 限制和权衡

**Turbopack 当前限制**：

1. **Webpack 插件不支持**
   ```javascript
   // ❌ 不支持
   webpack: (config) => {
     config.plugins.push(new WebpackPlugin());
     return config;
   }
   ```

2. **部分 Loader 需要适配**
   ```javascript
   // ⚠️ 可能需要检查兼容性
   {
     test: /\.md$/,
     use: 'raw-loader'  // 大多数 loader 可用
   }
   ```

3. **生产构建为 Beta**
   ```bash
   # ⚠️ 生产环境需谨慎
   npm run build --turbopack
   ```

---

## 实际应用

### 开发模式体验

**启动速度**：
```bash
# 使用 Turbopack
npm run dev

▲ Next.js 15.5.5
- Local:        http://localhost:3000
✓ Ready in 324ms  ⚡ 极快启动
```

**热更新体验**：
```bash
# 修改 src/app/page.tsx
# 浏览器自动刷新

⚡ Updated in 15ms  ⚡ 几乎即时
```

---

### 构建产物分析

```bash
# 生产构建
npm run build

# 输出示例
Route (app)              Size     First Load JS
┌ ○ /                    5.2 kB         95 kB
└ ○ /_not-found          871 B          91 kB

○  (Static)  prerendered as static HTML

# Turbopack 自动优化：
# - Code Splitting（路由级别）
# - Tree Shaking（移除未使用代码）
# - 压缩和混淆
```

---

### 调试技巧

**查看 Turbopack 日志**：
```bash
# 启用详细日志
TURBOPACK_VERBOSE=1 npm run dev

# 输出包含：
# - 编译的文件列表
# - 缓存命中率
# - 性能统计
```

**性能分析**：
```bash
# 启用性能追踪
NEXT_TURBOPACK_PROFILE=1 npm run dev

# 生成 Chrome DevTools 兼容的性能文件
# 可在 chrome://tracing 中查看
```

---

## 工作流程可视化

### 开发模式完整流程

```
1. 启动开发服务器
   npm run dev --turbopack
   ↓
2. Turbopack 初始化
   - 构建空的依赖图
   - 启动 HTTP 服务器 (localhost:3000)
   - 启动 WebSocket 服务器 (HMR)
   ⏱️ 完成：< 1 秒
   ↓
3. 用户访问 localhost:3000
   ↓
4. Turbopack 按需编译
   a) 解析 src/app/page.tsx
   b) 追踪依赖（Button.tsx, globals.css）
   c) 并行编译依赖模块
   d) 生成 JavaScript Bundle（内存中）
   e) 流式返回给浏览器
   ⏱️ 完成：200-500ms（首次）
   ↓
5. 浏览器渲染页面
   ↓
6. 开发者修改文件（Button.tsx）
   ↓
7. Turbopack 检测变更
   a) 查找依赖图中的受影响节点
   b) 仅重新编译变更的模块（函数级缓存）
   c) 通过 WebSocket 发送 HMR 更新
   ⏱️ 完成：10-50ms ⚡
   ↓
8. 浏览器热更新（无刷新）
   - 替换变更的模块
   - 保持应用状态
```

---

### 生产构建流程

```
1. 运行构建命令
   npm run build --turbopack
   ↓
2. Turbopack 全量编译
   - 编译所有页面和组件
   - 提取公共依赖（react, next）
   - 按路由拆分代码（Code Splitting）
   ↓
3. SWC 优化
   - 压缩代码
   - Tree Shaking
   - 移除 console（如配置）
   ↓
4. 生成静态资源
   - HTML（预渲染页面）
   - JavaScript Bundles（带 hash）
   - CSS 文件（提取和压缩）
   - 图片优化（Next.js Image）
   ↓
5. 输出到 .next 目录
   .next/
     ├── static/chunks/  # JavaScript bundles
     ├── static/css/     # CSS 文件
     ├── server/         # 服务端代码
     └── cache/          # 构建缓存
```

---

## 未来展望

### Turbopack 路线图

**已实现（v15.5）**：
- ✅ 开发模式稳定
- ✅ 基本生产构建
- ✅ HMR 极速更新
- ✅ CSS Modules 支持
- ✅ PostCSS 集成

**进行中**：
- 🚧 生产构建优化（目标：比 Webpack 快 10x）
- 🚧 Webpack 插件兼容层
- 🚧 更好的 Source Map

**未来计划**：
- 🔮 完整的 Webpack 插件支持
- 🔮 自定义 Loader API
- 🔮 更智能的缓存策略

---

## 常见问题

### Q1: 何时应该使用 Turbopack？
**A**:
- ✅ **开发模式**：强烈推荐（稳定且快）
- ⚠️ **生产构建**：小型项目可尝试（Beta）
- ❌ **依赖特定 Webpack 插件的项目**：暂不推荐

### Q2: 如何禁用 Turbopack？
```json
// package.json
{
  "scripts": {
    "dev": "next dev",  // 移除 --turbopack
    "build": "next build"
  }
}
```

### Q3: Turbopack 缓存在哪里？
```bash
# 缓存位置
.next/cache/turbopack/

# 清空缓存
rm -rf .next
npm run dev
```

### Q4: 构建错误怎么办？
```bash
# 1. 清空缓存重试
rm -rf .next node_modules/.cache
npm run build

# 2. 查看详细错误
TURBOPACK_VERBOSE=1 npm run build

# 3. 如果仍失败，临时使用 Webpack
npm run build  # 不带 --turbopack
```

---

## 总结

Turbopack 是 Next.js 性能飞跃的关键：

**核心优势**：
- 🦀 Rust 原生性能（比 Webpack 快 10-50x）
- ⚡ 函数级缓存（增量编译极致优化）
- 🚀 懒加载打包（按需编译）
- 🔥 极速热更新（< 50ms）

**工作原理**：
```
统一依赖图 → 函数级缓存 → 增量编译 → 并行处理 → 极速输出
```

**实际效果**（你的项目）：
- 开发服务器启动：< 500ms
- 热更新时间：10-50ms
- 构建速度：提升 5-25x

**未来趋势**：
Turbopack 将逐步替代 Webpack，成为 Next.js 的默认打包器。

---

**相关文档**：
- [上一篇：SWC 编译器架构](./04-swc-compiler-architecture.md)
- [下一篇：构建流程深度解析](./06-build-process-deep-dive.md)
- [Turbopack 官方文档](https://turbo.build/pack/docs)
