import AdminSettingsContent from './content';

// ★ここが重要！ビルドエラーを回避する設定
export const dynamic = 'force-dynamic';

export default function AdminSettingsPage() {
  return <AdminSettingsContent />;
}