'use client';
import { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import Image from 'next/image'; // ★この行を追加
import Link from 'next/link';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const STUDENT_DOMAIN = '@student.local';

export default function LoginPage() {
  const [inputId, setInputId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    console.log("1. ログイン処理開始");

    // ID入力ならドメインを付与、メアドならそのまま
    let emailToUse = inputId;
    if (!inputId.includes('@')) {
      emailToUse = inputId + STUDENT_DOMAIN;
    }

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: emailToUse,
        password,
      });

      if (error) {
        alert('ログイン失敗: ' + error.message);
        setLoading(false);
      } else {
        console.log("2. ログイン成功。リダイレクトします...");
        // ★重要: セッション保存を確実にするため少し待ってから強制移動
        setTimeout(() => {
            window.location.href = '/';
        }, 500);
      }
    } catch (err) {
      console.error("予期せぬエラー:", err);
      alert("システムエラーが発生しました");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded shadow-md w-full max-w-sm">
        <div className="text-center mb-6">
             <h1 className="text-xl font-bold text-blue-800">知能情報過去問管理システム</h1>
            {/* ★ここから追加：ロゴ画像 */}
           <div className="flex justify-center mb-4">
             <Image 
               src="/logo.png"       // publicフォルダに入れたファイル名
               alt="DataNoah Logo"   //Twitterでよくみるやつ
               width={180}           // 幅 (お好みで調整)
               height={60}           // 高さ (お好みで調整)
               priority              // 優先読み込み
               className="object-contain" 
             />
           </div>
           {/* ★ここまで */}
         {/* <div className="text-4xl mb-2">🐱🐱🐱</div> */}
        
           {/* <h1>
        <span className="text-5xl font-extrabold text-blue-400">DataNoah</span>
          </h1> */}
        </div>
        
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">
              ID
            </label>
            <input
              type="text"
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
        
         {/*これはユーザ側から登録ができる機能を実装しようとしたがいったん管理者側で一律登録するとする*/ }
        {/* <div className="mt-4 border-t pt-4 text-center">
            <Link href="/login/signup" className="text-sm text-green-600 font-bold hover:underline">
                新規登録はこちら
            </Link>
        </div> */}
        
        <div className="mt-4 text-xs text-center text-gray-400">
          <p>配布されたIDと</p>
          <p>パスワードでログイン</p>
        </div>
      </div>
    </div>
  );
}