'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { useParams } from 'next/navigation';
import Link from 'next/link';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function CourseDetail() {
  const params = useParams();
  const [role, setRole] = useState('viewer');
  const [currentUserEmail, setCurrentUserEmail] = useState(''); // ★追加: 自分のID表示用
  
  // データ格納用
  const [folder, setFolder] = useState<any>(null);
  const [newsList, setNewsList] = useState<any[]>([]);
  const [contents, setContents] = useState<any[]>([]);
  
  // スレッド用
  const [threads, setThreads] = useState<any[]>([]);
  const [newThreadBody, setNewThreadBody] = useState('');

  // モーダル制御等
  const [showNewsModal, setShowNewsModal] = useState(false);
  const [editingNews, setEditingNews] = useState<any>(null);
  const [showContentModal, setShowContentModal] = useState(false);
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [members, setMembers] = useState<any[]>([]);
  const [newMemberId, setNewMemberId] = useState('');

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentUserEmail(user.email || ''); // ★メールアドレス保存
        const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).single();
        if (p) setRole(p.role);
      }

      // 1. コース情報
      const { data: f } = await supabase.from('folders').select('*').eq('id', params.id).single();
      setFolder(f);

      if (f) {
        // 2. ニュース
        const { data: n } = await supabase.from('course_news').select('*').eq('folder_id', f.id).order('created_at', { ascending: false });
        setNewsList(n || []);
        // 3. コンテンツ
        const { data: c } = await supabase.from('course_contents').select('*').eq('folder_id', f.id).order('created_at', { ascending: false });
        setContents(c || []);
        
        fetchThreads(f.id); // スレッド取得
      }
    };
    init();
  }, [params.id]);

  // --- スレッド関連関数 ---
  const fetchThreads = async (folderId: string) => {
    const { data } = await supabase
      .from('threads')
      .select('*')
      .eq('folder_id', folderId)
      .order('created_at', { ascending: false });
    setThreads(data || []);
  };

  const handlePostThread = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newThreadBody.trim()) return;

    await fetch('/api/threads/create', {
        method: 'POST',
        body: JSON.stringify({
            folder_id: folder.id,
            user_email: currentUserEmail,
            body: newThreadBody
        })
    });
    setNewThreadBody('');
    fetchThreads(folder.id); // 更新
  };

  const handleDeleteThread = async (id: string) => {
    if(!confirm('削除しますか？')) return;
    await fetch('/api/threads/delete', { method: 'POST', body: JSON.stringify({ id }) });
    fetchThreads(folder.id);
  };

  // --- 既存のハンドラ ---
  const handleSaveNews = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const title = (form.elements.namedItem('title') as HTMLInputElement).value;
    const body = (form.elements.namedItem('body') as HTMLTextAreaElement).value;

    if (editingNews) {
      await fetch('/api/news/update', {
        method: 'POST',
        body: JSON.stringify({ id: editingNews.id, title, body }),
      });
      alert('ニュースを更新しました');
    } else {
      await fetch('/api/news/create', {
        method: 'POST',
        body: JSON.stringify({ folder_id: folder.id, title, body }),
      });
      alert('ニュースを作成しました');
    }
    setEditingNews(null); 
    window.location.reload();
  };

  const openEditModal = (news: any) => {
    setEditingNews(news);
    setShowNewsModal(true);
  };

  const closeNewsModal = () => {
    setEditingNews(null);
    setShowNewsModal(false);
  };

  const handleDeleteNews = async (newsId: string) => {
    if(!confirm('ニュースを削除しますか？')) return;
    const { error } = await supabase.from('course_news').delete().eq('id', newsId);
    if (!error) setNewsList(newsList.filter(n => n.id !== newsId));
  };

  const handleCreateContent = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    await fetch('/api/contents/create', {
      method: 'POST',
      body: JSON.stringify({
        folder_id: folder.id,
        parent_google_id: folder.google_folder_id,
        title: (form.elements.namedItem('title') as HTMLInputElement).value,
        description: '',
      }),
    });
    alert('リソースを作成しました');
    window.location.reload();
  };

  const handleDelete = async (table: string, id: string) => {
    if(!confirm('削除しますか？')) return;
    await supabase.from(table).delete().eq('id', id);
    window.location.reload();
  };

  const fetchMembers = async () => {
    if (!folder) return;
    const res = await fetch(`/api/enrollments/list?folderId=${folder.id}`);
    const data = await res.json();
    if (res.ok) setMembers(data);
  };

  const openMemberModal = () => {
    fetchMembers();
    setShowMemberModal(true);
  };

  const handleAddMemberInModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberId) return;
    const res = await fetch('/api/enrollments/add', {
        method: 'POST',
        body: JSON.stringify({ folder_id: folder.id, user_id_input: newMemberId })
    });
    if (res.ok) {
        alert('追加しました');
        setNewMemberId(''); 
        fetchMembers(); 
    } else {
        alert('エラーが発生しました');
    }
  };

  const handleDeleteMember = async (enrollmentId: string, email: string) => {
    if (!confirm(`${email} の閲覧権限を解除しますか？`)) return;
    await fetch('/api/enrollments/delete', {
        method: 'POST',
        body: JSON.stringify({ id: enrollmentId })
    });
    fetchMembers();
  };

  // リソース名変更
  const handleRenameContent = async (e: React.MouseEvent, contentId: string, currentTitle: string) => {
    e.preventDefault(); // リンク遷移防止
    const newTitle = prompt('新しいタイトルを入力してください', currentTitle);
    if (!newTitle || newTitle === currentTitle) return;

    await fetch('/api/contents/update', {
        method: 'POST',
        body: JSON.stringify({ id: contentId, title: newTitle })
    });
    window.location.reload();
  };


  if (!folder) return <div className="p-10">Loading...</div>;

  return (
    <div className="p-4 max-w-6xl mx-auto bg-white min-h-screen text-sm">
      
      {/* ナビゲーション & ID表示 */}
      <div className="flex justify-between items-center mb-2">
         <Link href="/" className="text-blue-700 font-bold hover:underline">
             My Courses &gt;
         </Link>
         {/* ★追加: ログインID表示 */}
         <div className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
            Logged in as: <span className="font-bold text-gray-700">{currentUserEmail.replace('@student.local', '')}</span>
         </div>
      </div>

      {/* ヘッダーエリア */}
      <div className="flex items-start mb-6 justify-between">
        <div className="flex items-start">
            <div className="w-16 h-16 mr-4">
                <div className="w-full h-full bg-gray-100 flex items-center justify-center text-4xl rounded border">🐱</div>
            </div>
            <div>
                <div className="text-gray-500 text-xs">{folder.course_code}</div>
                <h1 className="text-2xl font-bold text-blue-700">{folder.name}</h1>
                <div className="text-gray-600 mt-1">{folder.instructor}</div>
            </div>
        </div>
        
        {role === 'admin' && (
            <button 
                onClick={openMemberModal}
                className="bg-blue-600 text-white px-4 py-2 rounded shadow hover:bg-blue-700 text-sm font-bold flex items-center gap-2"
            >
                👥 履修者管理
            </button>
        )}
      </div>

      {/* タブメニュー */}
      <div className="flex border-b mb-6 bg-gray-100">
        {[].map(tab => (
            <div key={tab} className="px-6 py-2 text-gray-500 border-r border-gray-300 bg-gradient-to-b from-white to-gray-200">{tab}</div>
        ))}
        <div className="flex-1"></div>
        {/* <div className="px-4 py-2 font-bold text-gray-600 flex items-center bg-gray-200 border-l border-gray-300">💬 Forum</div> */}
        <div className="px-4 py-2 font-bold text-gray-700 flex items-center bg-white border-t-2 border-gray-400 -mb-[2px]">📖 Resources</div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        
        {/* Course News */}
        <div className="border rounded shadow-sm flex flex-col">
            <div className="bg-[#EAF9E3] px-3 py-2 border-b border-green-300 border-t-2 border-t-[#81C784] flex justify-between items-center">
                <h2 className="font-bold text-green-900 flex items-center">
                    <span className="mr-2">🌲</span> お知らせ
                </h2>
                {role === 'admin' && (
                    <button 
                      onClick={() => { setEditingNews(null); setShowNewsModal(true); }} 
                      className="text-xs bg-white border px-2 py-1 rounded shadow-sm hover:bg-gray-50"
                    >
                      New News
                    </button>
                )}
            </div>
            <div className="p-4 bg-white min-h-[250px] overflow-y-auto">
                {newsList.length === 0 && <p className="text-gray-500">No news.</p>}
                <ul className="space-y-2">
                    {newsList.map(news => (
                        <li key={news.id} className="border-b border-dotted pb-2 last:border-0">
                            <div className="flex justify-between items-baseline">
                                {/* ★修正: リンクで詳細ページへ */}
                                <Link 
                                    href={`/courses/${folder.id}/news/${news.id}`}
                                    className="text-blue-600 font-bold hover:underline cursor-pointer"
                                >
                                    ◆ {news.title}
                                </Link>
                                <span className="text-xs text-gray-500 ml-2 whitespace-nowrap">{new Date(news.created_at).toLocaleDateString()}</span>
                            </div>
                            
                            {role === 'admin' && (
                                <div className="ml-4 flex gap-2 mt-1">
                                    <button onClick={() => openEditModal(news)} className="text-xs text-blue-400 hover:text-blue-600">[編集]</button>
                                    <button onClick={() => handleDeleteNews(news.id)} className="text-xs text-red-400 hover:text-red-600">[削除]</button>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            </div>
        </div>

        {/* Threads (実装済み) */}
        <div className="border rounded shadow-sm flex flex-col">
            <div className="bg-[#EAF9E3] px-3 py-2 border-b border-green-300 border-t-2 border-t-[#81C784] flex justify-between items-center">
                <h2 className="font-bold text-green-900 flex items-center">
                    <span className="mr-2">💬</span> 掲示板
                </h2>
            </div>
            <div className="p-4 bg-white min-h-[250px] flex flex-col">
                {/* 投稿フォーム */}
                <form onSubmit={handlePostThread} className="mb-4 flex gap-2">
                    <input 
                        className="border p-2 rounded flex-1 text-sm"
                        placeholder="書き込み"
                        value={newThreadBody}
                        onChange={(e) => setNewThreadBody(e.target.value)}
                        required
                    />
                    <button type="submit" className="bg-green-600 text-white px-3 py-2 rounded text-xs font-bold">Post</button>
                </form>

                {/* スレッド一覧 */}
                <div className="flex-1 overflow-y-auto max-h-[300px] space-y-3">
                    {threads.length === 0 && <p className="text-gray-500 text-center">誰も書き込んでいない.</p>}
                    {threads.map(thread => (
                        <div key={thread.id} className="bg-gray-50 p-2 rounded border text-sm">
                            <div className="flex justify-between items-center mb-1">
                                <span className="font-bold text-blue-800 text-xs">
                                    {thread.user_email.replace('@student.local', '')}
                                </span>
                                <span className="text-xs text-gray-400">
                                    {new Date(thread.created_at).toLocaleString()}
                                    {/* 管理者なら削除可能 */}
                                    {role === 'admin' && (
                                        <button onClick={() => handleDeleteThread(thread.id)} className="ml-2 text-red-400 hover:text-red-600">×</button>
                                    )}
                                </span>
                            </div>
                            <p className="text-gray-800">{thread.body}</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
      </div>

      <div className="mb-8">
        <div className="bg-[#EAF9E3] px-3 py-2 border-b border-green-300 border-t-2 border-t-[#81C784] flex justify-between items-center mb-4">
            <h2 className="font-bold text-green-900 flex items-center">
                <span className="mr-2">📖</span> 資料
            </h2>
            {role === 'admin' && (
                <button onClick={() => setShowContentModal(true)} className="text-xs bg-white border px-2 py-1 rounded shadow-sm hover:bg-gray-50">Create Resource</button>
            )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {contents.map(content => {
                return (
                    <Link href={`/courses/${params.id}/resources/${content.id}`} key={content.id} className="block">
                        <div className="bg-white border p-3 rounded shadow-sm flex flex-col relative group hover:shadow-md transition cursor-pointer h-full">
                            <div className="flex mb-2">
                                <div className="text-4xl mr-3">📙</div>
                                <div>
                                    {/* <h3 className="font-bold text-blue-700 leading-tight mb-1 group-hover:underline">{content.title}</h3> */}
                                    <div className="flex items-center justify-between mb-1">
                                  <h3 className="font-bold text-blue-700 leading-tight group-hover:underline">
                                {content.title}
                                 </h3>
                                {role === 'admin' && (
                               <button 
                               onClick={(e) => handleRenameContent(e, content.id, content.title)}
                                    className="text-gray-400 hover:text-blue-600 p-1 z-20 relative" // z-20でリンクより手前に
                                    title="名前変更"
                                     >
                                     ✏️
                                 </button>
                                    )}
                                    </div>
                                    <p className="text-xs text-gray-500">{new Date(content.created_at).toLocaleString()}</p>
                                </div>
                            </div>
                            <div className="flex-1">
                                <p className="text-xs text-gray-500 mt-2">クリックして資料を確認・追加</p>
                            </div>
                            {role === 'admin' && (
                                <div className="mt-2 border-t pt-2 text-right">
                                    <button 
                                        onClick={(e) => { e.preventDefault(); handleDelete('course_contents', content.id); }} 
                                        className="text-xs text-red-400 hover:text-red-600 z-10 relative"
                                    >
                                        [削除]
                                    </button>
                                </div>
                            )}
                        </div>
                    </Link>
                );
            })}
        </div>
      </div>

      {/* 以下、モーダル各種 (省略せずそのまま記載) */}
      {showNewsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <form onSubmit={handleSaveNews} className="bg-white p-6 rounded shadow w-96">
                <h3 className="font-bold mb-4">{editingNews ? 'Edit News' : 'Create News'}</h3>
                <input name="title" placeholder="Title" required className="w-full border p-2 mb-2" defaultValue={editingNews ? editingNews.title : ''} />
                <textarea name="body" placeholder="Content" className="w-full border p-2 mb-4 h-24" defaultValue={editingNews ? editingNews.body : ''}></textarea>
                <div className="flex justify-end gap-2">
                    <button type="button" onClick={closeNewsModal} className="px-4 py-2 bg-gray-200">Cancel</button>
                    <button type="submit" className="px-4 py-2 bg-blue-600 text-white">{editingNews ? 'Update' : 'Post'}</button>
                </div>
            </form>
        </div>
      )}

      {showContentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <form onSubmit={handleCreateContent} className="bg-white p-6 rounded shadow w-96">
                <h3 className="font-bold mb-4">Create Resource</h3>
                <input name="title" placeholder="Title (e.g. 第1回資料)" required className="w-full border p-2 mb-2" />
                <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setShowContentModal(false)} className="px-4 py-2 bg-gray-200">Cancel</button>
                    <button type="submit" className="px-4 py-2 bg-blue-600 text-white">Create</button>
                </div>
            </form>
        </div>
      )}

      {showMemberModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white p-6 rounded shadow w-[500px] max-h-[80vh] flex flex-col">
                <div className="flex justify-between items-center mb-4 border-b pb-2">
                    <h3 className="font-bold text-lg">登録者リスト</h3>
                    <button onClick={() => setShowMemberModal(false)} className="text-gray-500 hover:text-gray-800">✖</button>
                </div>
                <form onSubmit={handleAddMemberInModal} className="flex gap-2 mb-6 bg-gray-50 p-3 rounded">
                    <input className="border p-2 rounded flex-1 text-sm" placeholder="ID (例: s2025001)" value={newMemberId} onChange={(e) => setNewMemberId(e.target.value)} />
                    <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded text-sm font-bold">追加</button>
                </form>
                <div className="flex-1 overflow-y-auto">
                    {members.length === 0 ? <p className="text-gray-500 text-center py-4">履修者はまだいません</p> : (
                        <table className="w-full text-sm text-left">
                            <thead className="bg-gray-100 text-gray-600"><tr><th className="p-2">User ID</th><th className="p-2 text-right">操作</th></tr></thead>
                            <tbody>
                                {members.map((m) => (
                                    <tr key={m.id} className="border-b">
                                        <td className="p-2 font-mono text-gray-700">{m.user_email.replace('@student.local', '')}</td>
                                        <td className="p-2 text-right"><button onClick={() => handleDeleteMember(m.id, m.user_email)} className="text-red-500 hover:text-red-700 border border-red-200 px-2 py-1 rounded text-xs">解除</button></td>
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
  );
}