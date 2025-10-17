'use client'

import { useState } from 'react';

export default function ApiProxyDemo() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      // 这个请求会被 rewrites 代理
      const res = await fetch('/api/posts/1');
      const json = await res.json();
      setData(json);
    } catch (error) {
      console.error('Error:', error);
    }
    setLoading(false);
  };

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-4">API Rewrites 代理演示</h1>

      <div className="mb-4">
        <button
          onClick={fetchData}
          disabled={loading}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 disabled:bg-gray-400"
        >
          {loading ? '加载中...' : '点击测试 API 代理'}
        </button>
      </div>

      <div className="bg-gray-100 p-4 rounded">
        <h2 className="font-bold mb-2">说明：</h2>
        <p className="mb-2">
          ✅ 浏览器请求：<code className="bg-white px-2 py-1">/api/posts/1</code>
        </p>
        <p className="mb-2">
          ✅ 实际代理到：<code className="bg-white px-2 py-1">https://jsonplaceholder.typicode.com/posts/1</code>
        </p>
        <p className="text-sm text-gray-600">
          （在 Network 标签中查看请求，地址栏不会改变）
        </p>
      </div>

      {data && (
        <div className="mt-4 bg-white p-4 rounded border">
          <h2 className="font-bold mb-2">返回数据：</h2>
          <pre className="text-sm overflow-auto">
            {JSON.stringify(data, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
