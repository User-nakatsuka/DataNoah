'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function Home() {
  const [folders, setFolders] = useState<any[]>([]);
  const [role, setRole] = useState('viewer');
  const [showModal, setShowModal] = useState(false);
  
  // ★追加: 編集中のコースを保持するState
  const [editingCourse, setEditingCourse] = useState<any>(null);
  
  const router = useRouter();

  useEffect(() => {
    const init = async () => {
      // 1. ログインチェック
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        window.location.href = '/login';
        return;
      }

      // 2. 権限チェック
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
      const userRole = profile?.role || 'viewer';
      setRole(userRole);

      // 3. コース一覧取得
      let folderData = [];
      if (userRole === 'admin') {
        const { data } = await supabase.from('folders').select('*').order('created_at');
        folderData = data || [];
      } else {
        const { data: enrollments } = await supabase
            .from('course_enrollments')
            .select('folder_id')
            .eq('user_email', user.email); 
        const myFolderIds = enrollments?.map(e => e.folder_id) || [];
        if (myFolderIds.length > 0) {
            const { data } = await supabase.from('folders').select('*').in('id', myFolderIds).order('created_at');
            folderData = data || [];
        }
      }
      setFolders(folderData);
    };
    init();
  }, []);

  // ログアウト処理
  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = '/login';
  };

  // コース作成・更新処理 (共通化)
  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    
    // 画像処理
    const iconFile = (form.elements.namedItem('icon') as HTMLInputElement).files?.[0];
    let iconData = undefined; // undefinedなら更新しない

    if (iconFile) {
      const reader = new FileReader();
      reader.readAsDataURL(iconFile);
      await new Promise(resolve => reader.onload = resolve);
      iconData = reader.result;
    } else if (editingCourse) {
      // 編集モードで画像が選択されていない場合は undefined のまま送る(変更なし)
    } else {
      // 新規作成で画像なしなら null
      iconData = null;
    }

    const body: any = {
      name: (form.elements.namedItem('name') as HTMLInputElement).value,
      course_code: (form.elements.namedItem('code') as HTMLInputElement).value,
      instructor: (form.elements.namedItem('instructor') as HTMLInputElement).value,
      color: (form.elements.namedItem('color') as HTMLInputElement).value,
    };

    if (iconData !== undefined) {
        body.icon_data = iconData;
    }

    if (editingCourse) {
        // --- 更新モード ---
        body.id = editingCourse.id;
        const res = await fetch('/api/folders/update', { method: 'POST', body: JSON.stringify(body) });
        if (res.ok) alert('コース情報を更新しました');
    } else {
        // --- 新規作成モード ---
        const res = await fetch('/api/folders/create', { method: 'POST', body: JSON.stringify(body) });
        if (res.ok) alert('コースを作成しました');
    }

    window.location.reload();
  };

  // 編集モーダルを開く
  const openEditModal = (e: React.MouseEvent, course: any) => {
    e.preventDefault(); // リンク遷移を防ぐ
    setEditingCourse(course);
    setShowModal(true);
  };

  // モーダルを閉じる
  const closeModal = () => {
    setEditingCourse(null);
    setShowModal(false);
  };

  // 削除処理
  const handleDeleteCourse = async (e: React.MouseEvent, folderId: string, folderName: string) => {
    e.preventDefault();
    if (!confirm(`講義「${folderName}」を削除しますか？\nDriveフォルダも削除されます。`)) return;
    const res = await fetch('/api/folders/delete', { method: 'POST', body: JSON.stringify({ id: folderId }) });
    if (res.ok) {
      alert('削除しました');
      setFolders(folders.filter(f => f.id !== folderId));
    } else {
      alert('削除失敗');
    }
  };

  // メンバー追加処理
  const handleAddMember = async (e: React.MouseEvent, folderId: string, folderName: string) => {
    e.preventDefault();
    const userIdInput = prompt(`「${folderName}」に追加するIDを入力してください\n(例: 2025001)`);
    if (!userIdInput) return;

    const res = await fetch('/api/enrollments/add', {
        method: 'POST',
        body: JSON.stringify({ folder_id: folderId, user_id_input: userIdInput })
    });
    const json = await res.json();
    if (res.ok) {
        alert(`ID: ${userIdInput} を追加しました`);
    } else {
        alert(`エラー: ${json.error}`);
    }
  };

  return (


    <div className="min-h-screen bg-white p-6">
  {/* ナビゲーション */}
      <div className="flex justify-between items-center mb-6">
         {/* ★追加: 教科書貸出へのリンク */}
         <Link href="/textbooks" className="flex items-center gap-2 bg-yellow-50 border border-yellow-200 px-4 py-2 rounded-lg shadow-sm hover:shadow-md transition">
             <span className="text-2xl">📚</span>
             <div>
                 <div className="font-bold text-yellow-800">教科書貸出センター</div>
                 <div className="text-xs text-yellow-600">在庫確認・申請はこちら</div>
             </div>
         </Link>

         {/* ログインID表示 */}
         {/* <div className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
             Logged in as: ...
         </div> */}
      </div>

      <header className="flex justify-between items-end mb-6 border-b pb-4">
        <h1 className="text-xl font-bold text-gray-800 bg-green-100 px-3 py-1 rounded-t border-b-2 border-green-500 inline-block">
          授業一覧
        </h1>
        
        <div className="flex gap-4 items-center">
            {role === 'admin' && (
              <div className="flex flex-col text-right text-xs mr-2">
                <Link href="/admin/settings" className="text-gray-600 hover:text-blue-600 underline">
                  ⚙ Drive連携設定
                </Link>
              </div>
            )}
            
            {role === 'admin' && (
                <button 
                    onClick={() => { setEditingCourse(null); setShowModal(true); }}
                    className="text-sm bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700"
                >
                    + 授業追加
                </button>
            )}
            
            <button onClick={handleLogout} className="text-sm text-red-500 border border-red-200 px-3 py-1 rounded hover:bg-red-50">
                ログアウト
            </button>
        </div>
      </header>

      {/* コース一覧 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {folders.map((folder) => (
          <Link href={`/courses/${folder.id}`} key={folder.id} className="block group relative">
            <div className={`flex border rounded shadow-sm hover:shadow-md transition bg-white overflow-hidden h-32`}>
              
              {/* 左側の色付きバー */}
              <div className="w-2" style={{ backgroundColor: folder.color || 'green' }}></div>
              
              {/* アイコンエリア */}
              <div className="w-24 bg-gray-50 flex items-center justify-center border-r overflow-hidden bg-gray-50">
                {folder.icon_data ? (
                    <img src={folder.icon_data} alt="icon" className="w-full h-full object-cover opacity-90" />
                ) : (
                    <span className="text-3xl">📚</span>
                )}
              </div>

              <div className="p-3 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-gray-500 mb-1">{folder.course_code}</div>
                  <h2 className="text-blue-700 font-bold text-lg leading-tight group-hover:underline">
                    {folder.name}
                  </h2>
                  <p className="text-sm text-gray-800 mt-1">{folder.instructor}</p>
                </div>
                
                <div className="flex justify-end items-end space-x-2 text-gray-300">
                  {role === 'admin' && (
                    <>
                        <button 
                            onClick={(e) => handleAddMember(e, folder.id, folder.name)}
                            className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded hover:bg-gray-200 z-10"
                            title="閲覧可能者を追加"
                        >
                            👤+
                        </button>

                        {/* ★追加: 編集ボタン */}
                        <button 
                            onClick={(e) => openEditModal(e, folder)}
                            className="text-gray-400 hover:text-blue-600 p-1 z-10"
                            title="編集"
                        >
                            ✏️
                        </button>

                        <button 
                            onClick={(e) => handleDeleteCourse(e, folder.id, folder.name)}
                            className="text-gray-400 hover:text-red-600 p-1 z-10"
                            title="削除"
                        >🗑️</button>
                    </>
                  )}
                  {/* <span></span> */}
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
      
      {folders.length === 0 && (
          <div className="text-center text-gray-500 mt-10 p-10 border border-dashed rounded bg-gray-50">
              <p>表示できるコースがありません。</p>
          </div>
      )}

      {/* コース作成・編集モーダル */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleSaveCourse} className="bg-white p-6 rounded shadow-lg w-full max-w-md">
            <h3 className="font-bold text-lg mb-4">
                {editingCourse ? 'コース情報の編集' : '新規コース作成'}
            </h3>
            
            <label className="block text-xs font-bold mb-1">講義名</label>
            <input 
                name="name" 
                required 
                className="w-full border p-2 mb-2 rounded" 
                defaultValue={editingCourse?.name || ''}
            />
            
            <label className="block text-xs font-bold mb-1">講義時期</label>
            <input 
                name="code" 
                className="w-full border p-2 mb-2 rounded" 
                defaultValue={editingCourse?.course_code || ''}
            />
            
            <label className="block text-xs font-bold mb-1">担当教員</label>
            <input 
                name="instructor" 
                className="w-full border p-2 mb-2 rounded" 
                defaultValue={editingCourse?.instructor || ''}
            />
            
            <div className="flex gap-4 mb-4">
                <div className="flex-1">
                    <label className="block text-xs font-bold mb-1">テーマカラー</label>
                    <div className="flex items-center gap-2">
                        <input 
                            type="color" 
                            name="color" 
                            defaultValue={editingCourse?.color || '#4caf50'} 
                            className="h-10 w-10 p-0 border-0" 
                        />
                        <span className="text-xs text-gray-500">選択</span>
                    </div>
                </div>
                <div className="flex-1">
                     <label className="block text-xs font-bold mb-1">
                        アイコン画像
                        {editingCourse && <span className="font-normal text-gray-400 ml-1">(変更する場合のみ選択)</span>}
                     </label>
                     <input type="file" name="icon" accept="image/*" className="text-xs" />
                </div>
            </div>

            <div className="flex justify-end gap-2 mt-4">
              <button type="button" onClick={closeModal} className="px-4 py-2 text-gray-600">キャンセル</button>
              <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded">
                  {editingCourse ? '更新' : '作成'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}