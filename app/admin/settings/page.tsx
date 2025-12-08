'use client';

import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Suspense } from 'react';

// 1. useSearchParamsを使う「中身」のコンポーネント
function SettingsInner() {
  const searchParams = useSearchParams();
  const status = searchParams.get('status');
  const isConnected = status === 'connected';

  return (
    <div className="p-10 max-w-2xl mx-auto">
      <header className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold">管理者設定</h1>
        <Link 
          href="/" 
          className="text-blue-600 hover:underline text-sm font-bold"
        >
          ← ファイル一覧へ戻る
        </Link>
      </header>
      
      {isConnected && (
        <div className="mb-6 bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative">
          <strong className="font-bold">成功！ </strong>
          <span className="block sm:inline">Google Driveとの接続が完了しました。</span>
        </div>
      )}

      <div className="border p-6 rounded bg-white shadow-sm">
        <h2 className="text-xl font-semibold mb-4 flex items-center">
          Google Drive連携
          <span className={`ml-3 text-xs px-2 py-1 rounded-full ${isConnected ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
            {isConnected ? '接続済み' : '未確認'}
          </span>
        </h2>
        
        <p className="mb-6 text-gray-600 text-sm leading-relaxed">
          ファイルを保存するGoogleアカウントと接続します。<br/>
          (初回のみ、または接続が切れた場合に実行してください)
        </p>
        
        <a 
          href="/api/auth/login/google"
          className="inline-flex items-center justify-center bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 transition-colors shadow"
        >
          Google Driveと再接続する
        </a>
      </div>
      
      <div className="mt-8">
        <Link 
          href="/" 
          className="block w-full text-center border border-gray-300 bg-gray-50 text-gray-700 px-4 py-2 rounded hover:bg-gray-100"
        >
          トップページへ戻る
        </Link>
      </div>
    </div>
  );
}

// 2. それをSuspenseで包んでエクスポートする「外側」のコンポーネント
export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">Loading...</div>}>
      <SettingsInner />
    </Suspense>
  );
}