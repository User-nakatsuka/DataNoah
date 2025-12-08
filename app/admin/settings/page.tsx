import { Suspense } from 'react';
import SettingsForm from './settings-form';

// ★これでVercelに「このページは静的に作ろうとするな！」と命令します
// ('use client'がないサーバーコンポーネントだからこそ、この設定が効きます)
export const dynamic = 'force-dynamic';

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">Loading settings...</div>}>
      <SettingsForm />
    </Suspense>
  );
}