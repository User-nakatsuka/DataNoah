import { Suspense } from 'react';
import SettingsContent from './content';

// ビルドエラー回避のおまじない
export const dynamic = 'force-dynamic';

export default function AdminSettingsPage() {
  return (
    // ★ここで包むのが正解です
    <Suspense fallback={<div className="p-10 text-center">読み込み中...</div>}>
      <SettingsContent />
    </Suspense>
  );
}