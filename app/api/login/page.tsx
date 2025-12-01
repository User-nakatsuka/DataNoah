'use client';
import { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { useRouter } from 'next/navigation';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// IDログイン用のダミー・ドメイン (これを裏でくっつけます)
const STUDENT_DOMAIN = '@student.local';

export default function LoginPage() {
  const [inputId, setInputId] = useState(''); // ID または Email
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // ★ロジック: 入力値に「@」が含まれていなければ、学生IDとみなしてドメインを付与
    let emailToUse = inputId;
    if (!inputId.includes('@')) {
      emailToUse = inputId + STUDENT_DOMAIN;
    }
    
    const { error } = await supabase.auth.signInWithPassword({
      email: emailToUse,
      password,
    });

    if (error) {
      alert('ログイン失敗: IDまたはパスワードが違います');
      setLoading(false);
    } else {
      router.push('/'); 
      router.refresh();
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded shadow-md w-full max-w-sm">
        <div className="text-center mb-6">
           <div className="text-4xl mb-2">🎓</div>
           <h1 className="text-xl font-bold text-blue-800">manaba (clone)</h1>
        </div>
        
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">
              ユーザーID または Email
            </label>
            <input
              type="text" // emailではなくtextにする
              required
              placeholder="例: s2025001"
              className="w-full p-2 border rounded focus:outline-none focus:border-blue-500"
              value={inputId}
              onChange={(e) => setInputId(e.target.value)}
            />
          </div>
          
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">パスワード</label>
            <input
              type="password"
              required
              className="w-full p-2 border rounded focus:outline-none focus:border-blue-500"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-2 text-white bg-blue-600 rounded hover:bg-blue-700 font-bold transition"
          >
            {loading ? '認証中...' : 'ログイン'}
          </button>
        </form>
        
        <div className="mt-6 text-xs text-gray-500 border-t pt-4">
            <p>管理者: メールアドレスでログイン</p>
            <p>学生: 配布されたIDでログイン</p>
        </div>
      </div>
    </div>
  );
}