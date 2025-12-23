'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import Link from 'next/link';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function TextbookPage() {
  const [role, setRole] = useState('viewer');
  const [userEmail, setUserEmail] = useState('');
  const [textbooks, setTextbooks] = useState<any[]>([]);
  
  const [adminRentals, setAdminRentals] = useState<any[]>([]);
  const [myRentals, setMyRentals] = useState<any[]>([]);

  const [showModal, setShowModal] = useState(false); // 追加・編集兼用モーダル
  const [editingBook, setEditingBook] = useState<any>(null); // 編集中の本
  
  const [showAdminModal, setShowAdminModal] = useState(false);

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { window.location.href = '/login'; return; }
      
      setUserEmail(user.email || '');
      const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).single();
      const userRole = p?.role || 'viewer';
      setRole(userRole);

      fetchData(user.email || '', userRole);
    };
    init();
  }, []);

  const fetchData = async (email: string, currentRole: string) => {
    // 1. 教科書一覧 (授業期順)
    const { data: t } = await supabase.from('textbooks').select('*').order('term', { ascending: false });
    setTextbooks(t || []);
    
    // 2. 自分の申請状況
    const { data: my } = await supabase.from('rentals').select('*').eq('user_email', email);
    setMyRentals(my || []);

    // 3. 管理者用履歴
    if (currentRole === 'admin') {
        const { data: r } = await supabase
            .from('rentals')
            .select('*, textbooks(title)')
            .order('created_at', { ascending: false });
        setAdminRentals(r || []);
    }
  };

  // 画像圧縮
  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const scale = MAX_WIDTH / img.width;
        if (scale >= 1) { canvas.width = img.width; canvas.height = img.height; }
        else { canvas.width = MAX_WIDTH; canvas.height = img.height * scale; }
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.7)); 
      };
      img.onerror = (err) => reject(err);
    });
  };

  // 保存処理 (新規作成 & 更新)
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    
    const file = (form.elements.namedItem('image') as HTMLInputElement).files?.[0];
    let imageData = undefined;

    if (file) {
        try { imageData = await compressImage(file); } catch { alert('画像処理失敗'); return; }
    } else if (!editingBook) {
        imageData = null; // 新規で画像なし
    }

    const body: any = {
      title: (form.elements.namedItem('title') as HTMLInputElement).value,
      term: (form.elements.namedItem('term') as HTMLInputElement).value,
      instructor: (form.elements.namedItem('instructor') as HTMLInputElement).value,
      total_quantity: Number((form.elements.namedItem('quantity') as HTMLInputElement).value),
      return_deadline: (form.elements.namedItem('deadline') as HTMLInputElement).value,
    };

    if (imageData !== undefined) body.image_data = imageData;

    let res;
    if (editingBook) {
        // 更新
        body.id = editingBook.id;
        res = await fetch('/api/textbooks/update', { method: 'POST', body: JSON.stringify(body) });
    } else {
        // 新規
        res = await fetch('/api/textbooks/create', { method: 'POST', body: JSON.stringify(body) });
    }

    if(res.ok) {
        alert(editingBook ? '更新しました' : '登録しました');
        setShowModal(false);
        setEditingBook(null);
        fetchData(userEmail, role);
    } else {
        alert('エラーが発生しました');
    }
  };

  // 教科書削除
  const handleDeleteTextbook = async (id: string, title: string) => {
    if(!confirm(`「${title}」を削除しますか？\nこれまでの貸出履歴も全て消えます。`)) return;
    const res = await fetch('/api/textbooks/delete', { method: 'POST', body: JSON.stringify({ id }) });
    if(res.ok) {
        alert('削除しました');
        fetchData(userEmail, role);
    } else {
        alert('削除に失敗しました');
    }
  };

  // 貸出申請
  const handleRequest = async (textbookId: string, title: string) => {
    if(!confirm(`「${title}」の貸出を申請しますか？`)) return;
    const res = await fetch('/api/textbooks/request', {
        method: 'POST',
        body: JSON.stringify({ textbook_id: textbookId, user_email: userEmail })
    });
    if(res.ok) {
        alert('申請しました');
        fetchData(userEmail, role);
    } else {
        alert('申請エラー');
    }
  };

  // 申請キャンセル
  const handleCancel = async (rentalId: string) => {
    if(!confirm('申請を取り消しますか？')) return;
    const res = await fetch('/api/textbooks/cancel', { method: 'POST', body: JSON.stringify({ rental_id: rentalId }) });
    if(res.ok) {
        alert('キャンセルしました');
        fetchData(userEmail, role);
    } else {
        alert('キャンセル失敗');
    }
  };

  // 管理者アクション
  const handleAction = async (rentalId: string, action: string, textbookId: string) => {
    if(!confirm('処理を実行しますか？')) return;
    const res = await fetch('/api/textbooks/action', {
        method: 'POST',
        body: JSON.stringify({ rental_id: rentalId, action, textbook_id: textbookId })
    });
    if(res.ok) {
        alert('処理完了しました');
        fetchData(userEmail, role);
    } else {
        const json = await res.json();
        alert('エラー: ' + json.error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-end mb-2">
            <div className="text-xs text-gray-500 bg-white border px-3 py-1 rounded-full shadow-sm">
                Logged in as: <span className="font-bold text-gray-700">{userEmail.replace('@student.local', '')}</span>
            </div>
        </div>

        <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                <span>📚</span> 教科書貸出センター
            </h1>
            <div className="flex gap-4">
                <Link href="/" className="text-blue-600 hover:underline flex items-center">← Topへ戻る</Link>
                {role === 'admin' && (
                    <>
                        <button onClick={() => setShowAdminModal(true)} className="bg-yellow-500 text-white px-4 py-2 rounded font-bold hover:bg-yellow-600 transition">
                            管理パネル 
                            {adminRentals.filter(r => r.status === 'pending').length > 0 && (
                                <span className="ml-2 bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                                    {adminRentals.filter(r => r.status === 'pending').length}
                                </span>
                            )}
                        </button>
                        <button 
                            onClick={() => { setEditingBook(null); setShowModal(true); }}
                            className="bg-blue-600 text-white px-4 py-2 rounded font-bold hover:bg-blue-700 transition"
                        >
                            + 教科書登録
                        </button>
                    </>
                )}
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {textbooks.length === 0 && <div className="col-span-full text-center py-10 text-gray-500">登録されている教科書はありません。</div>}
            
            {textbooks.map(book => {
                const myRequest = myRentals.find(r => r.textbook_id === book.id && (r.status === 'pending' || r.status === 'approved'));
                
                return (
                    <div key={book.id} className="bg-white rounded-lg shadow overflow-hidden flex flex-col group hover:shadow-lg transition relative">
                        {/* ★復活: 管理者用ボタン (編集・削除) */}
                        {role === 'admin' && (
                            <div className="absolute top-2 left-2 z-10 flex gap-1">
                                <button 
                                    onClick={() => handleDeleteTextbook(book.id, book.title)}
                                    className="bg-white bg-opacity-90 text-gray-500 p-1.5 rounded-full hover:bg-red-500 hover:text-white shadow"
                                    title="削除"
                                >
                                    🗑️
                                </button>
                                <button 
                                    onClick={() => { setEditingBook(book); setShowModal(true); }}
                                    className="bg-white bg-opacity-90 text-gray-500 p-1.5 rounded-full hover:bg-blue-500 hover:text-white shadow"
                                    title="編集"
                                >
                                    ✏️
                                </button>
                            </div>
                        )}
                        
                        <div className="h-48 bg-gray-200 flex items-center justify-center overflow-hidden relative">
                            {book.image_data ? (
                                <img src={book.image_data} alt={book.title} className="w-full h-full object-cover" />
                            ) : (
                                <span className="text-4xl">📖</span>
                            )}
                            <div className="absolute top-2 right-2 bg-black bg-opacity-60 text-white text-xs px-2 py-1 rounded">
                                {book.term}
                            </div>
                        </div>
                        <div className="p-4 flex-1 flex flex-col">
                            <h2 className="text-xl font-bold text-gray-800 mb-1">{book.title}</h2>
                            <p className="text-sm text-gray-600 flex items-center gap-1">
                                <span>👨‍🏫</span> {book.instructor}
                            </p>
                            
                            <div className="mt-4 text-sm bg-gray-50 p-2 rounded">
                                <div className="flex justify-between mb-1">
                                    <span>貸出可能数:</span>
                                    <span className={`font-bold ${book.available_quantity > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                        {book.available_quantity} / {book.total_quantity}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span>返却期限:</span>
                                    <span className="font-mono">{book.return_deadline}</span>
                                </div>
                            </div>

                            <div className="mt-4 pt-4 border-t text-center">
                                {myRequest ? (
                                    myRequest.status === 'pending' ? (
                                        <button 
                                            onClick={() => handleCancel(myRequest.id)}
                                            className="w-full bg-yellow-100 text-yellow-700 border border-yellow-300 py-2 rounded font-bold hover:bg-yellow-200 transition"
                                        >
                                            申請済み (キャンセル)
                                        </button>
                                    ) : (
                                        <button disabled className="w-full bg-blue-100 text-blue-800 py-2 rounded font-bold cursor-default">
                                            貸出中
                                        </button>
                                    )
                                ) : book.available_quantity > 0 ? (
                                    <button 
                                        onClick={() => handleRequest(book.id, book.title)}
                                        className="w-full bg-green-600 text-white py-2 rounded hover:bg-green-700 transition font-bold"
                                    >
                                        貸出申請する
                                    </button>
                                ) : (
                                    <button disabled className="w-full bg-gray-300 text-gray-500 py-2 rounded cursor-not-allowed font-bold">
                                        在庫なし (貸出不可)
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>

        {/* --- モーダル: 教科書 追加/編集 (兼用) --- */}
        {showModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                <form onSubmit={handleSave} className="bg-white p-6 rounded w-[500px] shadow-lg">
                    <h3 className="font-bold text-lg mb-4 border-b pb-2">
                        {editingBook ? '教科書情報を編集' : '新規教科書登録'}
                    </h3>
                    
                    <label className="block text-xs font-bold mb-1">教科書名・授業名</label>
                    <input 
                        name="title" required 
                        className="w-full border p-2 mb-3 rounded" 
                        defaultValue={editingBook?.title || ''}
                    />
                    
                    <div className="flex gap-2 mb-3">
                        <div className="flex-1">
                            <label className="block text-xs font-bold mb-1">授業期</label>
                            <input name="term" className="w-full border p-2 rounded" required defaultValue={editingBook?.term || ''} />
                        </div>
                        <div className="flex-1">
                            <label className="block text-xs font-bold mb-1">担当教官</label>
                            <input name="instructor" className="w-full border p-2 rounded" defaultValue={editingBook?.instructor || ''} />
                        </div>
                    </div>

                    <div className="flex gap-2 mb-3">
                        <div className="w-1/3">
                            <label className="block text-xs font-bold mb-1">冊数</label>
                            <input 
                                name="quantity" type="number" 
                                className="w-full border p-2 rounded" 
                                defaultValue={editingBook?.total_quantity || 1}
                            />
                        </div>
                        <div className="w-2/3">
                            <label className="block text-xs font-bold mb-1">返却期限</label>
                            <input 
                                name="deadline" type="date" 
                                className="w-full border p-2 rounded" required 
                                defaultValue={editingBook?.return_deadline || ''}
                            />
                        </div>
                    </div>

                    <label className="block text-xs font-bold mb-1">
                        表紙写真
                        {editingBook && <span className="font-normal text-gray-400 ml-1">(変更する場合のみ選択)</span>}
                    </label>
                    <input name="image" type="file" accept="image/*" className="mb-6 w-full text-sm" />
                    
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => { setShowModal(false); setEditingBook(null); }} className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300">キャンセル</button>
                        <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
                            {editingBook ? '更新' : '登録'}
                        </button>
                    </div>
                </form>
            </div>
        )}

        {/* --- モーダル: 管理パネル (Admin) --- */}
        {showAdminModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                <div className="bg-white p-6 rounded w-[900px] max-h-[85vh] flex flex-col shadow-lg">
                    <div className="flex justify-between mb-4 border-b pb-2">
                        <h3 className="font-bold text-lg">貸出管理パネル</h3>
                        <button onClick={() => setShowAdminModal(false)} className="text-gray-500 hover:text-black">✖</button>
                    </div>
                    <div className="overflow-y-auto flex-1">
                        {adminRentals.length === 0 ? <p className="text-center text-gray-500 py-10">履歴はありません</p> : (
                            <table className="w-full text-sm text-left">
                                <thead className="bg-gray-100 text-gray-700 sticky top-0">
                                    <tr><th className="p-3">状態</th><th className="p-3">教科書</th><th className="p-3">申請者</th><th className="p-3">申請日</th><th className="p-3 text-right">操作</th></tr>
                                </thead>
                                <tbody className="divide-y">
                                    {adminRentals.map(r => (
                                        <tr key={r.id} className="hover:bg-gray-50">
                                            <td className="p-3">
                                                <span className={`px-2 py-1 rounded-full text-xs font-bold inline-block w-20 text-center ${r.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : r.status === 'approved' ? 'bg-green-100 text-green-800' : r.status === 'returned' ? 'bg-gray-100 text-gray-600' : 'bg-red-100 text-red-800'}`}>{r.status === 'pending' ? '申請中' : r.status === 'approved' ? '貸出中' : r.status === 'returned' ? '返却済' : '却下'}</span>
                                            </td>
                                            <td className="p-3"><div className="font-bold">{r.textbooks?.title}</div><div className="text-xs text-gray-500">{r.textbooks?.term}</div></td>
                                            <td className="p-3 font-mono text-xs text-gray-600">{r.user_email.replace('@student.local', '')}</td>
                                            <td className="p-3 text-xs text-gray-500">{new Date(r.created_at).toLocaleDateString()}</td>
                                            <td className="p-3 text-right">
                                                {r.status === 'pending' && <div className="flex justify-end gap-1"><button onClick={() => handleAction(r.id, 'approve', r.textbook_id)} className="bg-green-600 text-white px-3 py-1 rounded text-xs hover:bg-green-700">承認</button><button onClick={() => handleAction(r.id, 'reject', r.textbook_id)} className="bg-red-500 text-white px-3 py-1 rounded text-xs hover:bg-red-600">却下</button></div>}
                                                {r.status === 'approved' && <button onClick={() => handleAction(r.id, 'return', r.textbook_id)} className="bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700">返却済にする</button>}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>
            </div>
        )}
      </div>
    </div>
  );
}