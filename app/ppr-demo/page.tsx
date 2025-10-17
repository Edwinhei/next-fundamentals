import { Suspense } from 'react';

// 启用 PPR（实验性功能）
// ⚠️ 需要 Next.js canary 版本，稳定版不支持
// export const experimental_ppr = true;

// 模拟慢速数据获取
async function slowFetch() {
  await new Promise(resolve => setTimeout(resolve, 3000)); // 延迟 3 秒
  return { name: 'Alice', email: 'alice@example.com' };
}

// 动态组件（服务端组件，但有数据依赖）
async function UserInfo() {
  const user = await slowFetch();  // ← 在服务端等待 3 秒

  return (
    <div className="p-4 bg-green-100 border border-green-300 rounded">
      <h2 className="font-bold">用户信息（动态内容）</h2>
      <p>姓名：{user.name}</p>
      <p>邮箱：{user.email}</p>
      <p className="text-xs text-gray-600 mt-2">
        ✅ 这部分在服务端渲染（延迟 3 秒）
      </p>
    </div>
  );
}

// 骨架屏（占位符）
function Skeleton() {
  return (
    <div className="p-4 bg-gray-100 border border-gray-300 rounded animate-pulse">
      <div className="h-4 bg-gray-300 rounded w-1/2 mb-2"></div>
      <div className="h-3 bg-gray-300 rounded w-3/4 mb-2"></div>
      <div className="h-3 bg-gray-300 rounded w-2/3"></div>
      <p className="text-xs text-gray-600 mt-2">
        ⏳ 加载中...（等待服务端渲染）
      </p>
    </div>
  );
}

// 页面组件
export default function PPRDemo() {
  return (
    <div className="p-8 max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold mb-4">PPR 工作原理演示</h1>

      {/* 静态部分：构建时生成，立即显示 */}
      <div className="mb-4 p-4 bg-blue-100 border border-blue-300 rounded">
        <h2 className="font-bold">静态内容</h2>
        <p>这部分在构建时就生成了，立即显示 ⚡</p>
        <p className="text-xs text-gray-600 mt-2">
          ✅ 用户访问页面时立即看到（~ 50ms）
        </p>
      </div>

      <div className="mb-4 p-4 bg-yellow-100 border border-yellow-300 rounded">
        <h2 className="font-bold">观察步骤：</h2>
        <ol className="list-decimal list-inside text-sm">
          <li>页面立即加载，显示静态内容和骨架屏</li>
          <li>等待 3 秒...</li>
          <li>骨架屏被替换为真实的用户信息</li>
        </ol>
        <p className="text-xs text-gray-600 mt-2">
          💡 打开 DevTools → Network，观察响应是分段传输的
        </p>
      </div>

      {/* 动态部分：请求时流式传输 */}
      <Suspense fallback={<Skeleton />}>
        <UserInfo />  {/* 服务端组件，延迟渲染 */}
      </Suspense>

      <div className="mt-4 p-4 bg-purple-100 border border-purple-300 rounded text-sm">
        <h3 className="font-bold mb-2">技术细节：</h3>
        <ul className="list-disc list-inside space-y-1">
          <li><code>UserInfo</code> 是 <strong>服务端组件</strong>（不是客户端）</li>
          <li>数据在 <strong>服务端</strong> 查询（慢速 API/数据库）</li>
          <li>HTML 在 <strong>服务端</strong> 渲染</li>
          <li>通过 <strong>HTTP Streaming</strong> 流式传输到浏览器</li>
          <li>浏览器接收后 <strong>填充占位符</strong>（无需 JavaScript 执行）</li>
        </ul>
      </div>
    </div>
  );
}
