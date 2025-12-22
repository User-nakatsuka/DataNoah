'use client';

import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';

function SettingsInner() {
  const searchParams = useSearchParams();
  const urlStatus = searchParams.get('status'); // URLの ?status=connected
  
  // 本当の接続状態（DB確認結果）
  const [isDbConnected, setIsDbConnected] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);

  // 画面が開かれたらAPIに確認しにいく
  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch('/api/system/status');
        const data = await res.json();
        setIsDbConnected(data.connected);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    checkStatus();
  }, []);

  // URLで「成功」と出ているか、またはDBに既にデータがある場合「接続済み」とする
  const isConnected = urlStatus === 'connected' || isDbConnected;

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
      
      {/* 接続直後の成功メッセージ */}
      {urlStatus === 'connected' && (
        <div className="mb-6 bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative">
          <strong className="font-bold">成功！ </strong>
          <span className="block sm:inline">Google Driveとの接続が完了しました。</span>
        </div>
      )}

      <div className="border p-6 rounded bg-white shadow-sm">
        <h2 className="text-xl font-semibold mb-4 flex items-center">
          Google Drive連携
          {loading ? (
            <span className="ml-3 text-xs px-2 py-1 bg-gray-100 text-gray-500 rounded-full">確認中...</span>
          ) : (
            <span className={`ml-3 text-xs px-2 py-1 rounded-full ${isConnected ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                {isConnected ? '接続済み' : '未接続'}
            </span>
          )}
        </h2>
        
        <p className="mb-6 text-gray-600 text-sm leading-relaxed">
          ファイルを保存するGoogleアカウントと接続します。<br/>
          (初回のみ、または接続が切れた場合に実行してください)
        </p>
        
        <a 
          href="/api/auth/login/google"
          className="inline-flex items-center justify-center bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 transition-colors shadow"
        >
          {isConnected ? 'Google Driveと再接続する' : 'Google Driveと接続する'}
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

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">Loading...</div>}>
      <SettingsInner />
    </Suspense>
  );
}