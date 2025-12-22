'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { useParams } from 'next/navigation';
import Link from 'next/link';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function ResourceDetail() {
  const params = useParams(); 
  const [role, setRole] = useState('viewer');
  
  const [content, setContent] = useState<any>(null);
  const [sections, setSections] = useState<any[]>([]);
  const [files, setFiles] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).single();
        if (p) setRole(p.role);
      }

      const { data: c } = await supabase.from('course_contents').select('*').eq('id', params.contentId).single();
      setContent(c);

      if (c) {
        fetchData(c.id);
      }
    };
    init();
  }, [params.contentId]);

const fetchData = async (contentId: string) => {
    console.log("🔍 データ取得開始: ContentID =", contentId);

    // セクション取得
    const { data: s, error: sErr } = await supabase.from('content_sections').select('*').eq('content_id', contentId).order('created_at');
    console.log("  - セクション:", s, "エラー:", sErr);
    setSections(s || []);

    // ファイル取得
    const { data: f, error: fErr } = await supabase.from('files').select('*').eq('content_id', contentId);
    console.log("  - ファイル:", f, "エラー:", fErr); // ★ここに注目
    setFiles(f || []);
  };

  // ファイル名変更機能
  const handleRenameFile = async (fileId: string, currentName: string) => {
    const newName = prompt('新しいファイル名を入力してください', currentName);
    if (!newName || newName === currentName) return;

    await fetch('/api/files/update', {
        method: 'POST',
        body: JSON.stringify({ id: fileId, name: newName })
    });
    fetchData(content.id); // 再読み込み
  };

  const handleAddSection = async () => {
    const title = prompt('新しいセクション名を入力してください（例: 本日の演習資料）');
    if (!title) return;

    await fetch('/api/sections/create', {
      method: 'POST',
      body: JSON.stringify({ content_id: content.id, title }),
    });
    fetchData(content.id);
  };

  // ★修正: 50MB制限を追加
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>, sectionId: string) => {
    if (!e.target.files?.length) return;
    const file = e.target.files[0];

    // 50MB制限 (50 * 1024 * 1024 bytes)
    const MAX_SIZE = 50 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
        alert('ファイルサイズが大きすぎます (50MB以下にしてください)');
        e.target.value = ''; // 入力をリセット
        return;
    }

    setUploading(true);
    
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder_id', content.folder_id);
    formData.append('content_id', content.id);
    formData.append('section_id', sectionId);
    formData.append('google_folder_id', content.google_folder_id);

    await fetch('/api/files/upload', { method: 'POST', body: formData });
    
    setUploading(false);
    alert('追加しました');
    fetchData(content.id);
  };

  const handleDownload = (fileId: string) => {
    window.open(`/api/files/download?fileId=${fileId}`, '_blank');
  };

  const handleDeleteFile = async (id: string) => {
    if(!confirm('削除しますか？')) return;
    await supabase.from('files').delete().eq('id', id);
    fetchData(content.id);
  };
  
  const handleDeleteSection = async (id: string) => {
    if(!confirm('セクションを削除しますか？中身のファイルも消えます。')) return;
    await supabase.from('content_sections').delete().eq('id', id);
    fetchData(content.id);
  };

  if (!content) return <div className="p-10">Loading...</div>;

  return (
    <div className="p-6 max-w-6xl mx-auto bg-white min-h-screen flex gap-6 text-sm">
      
      {/* メインエリア */}
      <div className="flex-1">
        {/* ★追加: My Courses へ戻るリンク */}
        <div className="mb-2">
            <Link href="/" className="text-blue-700 font-bold hover:underline">
                授業一覧へ戻る &gt;
            </Link>
        </div>

        <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-yellow-100 border border-yellow-400 rounded flex items-center justify-center text-2xl shadow-sm">
                📙
            </div>
            <div>
                <h1 className="text-xl font-bold text-blue-800">{content.title}</h1>
            </div>
        </div>

        <div className="bg-[#f0f9e8] p-2 text-right text-xs text-gray-600 border-b mb-6 flex justify-end items-center gap-4">
            <span>Updated: {new Date(content.created_at).toLocaleString()}</span>
            {/* <button className="bg-gray-100 border px-2 py-1 rounded shadow-sm text-gray-500">Change to Checked</button> */}
        </div>

        <div className="space-y-8">
            {sections.map(section => {
                const sectionFiles = files.filter(f => f.section_id === section.id);

                return (
                    <div key={section.id}>
                        <div className="bg-[#eaf9e3] border-l-4 border-[#8bc34a] px-4 py-2 font-bold text-gray-800 mb-4 flex justify-between group">
                            <h3>{section.title}</h3>
                            {role === 'admin' && (
                                <button onClick={() => handleDeleteSection(section.id)} className="text-xs text-red-300 hover:text-red-500">削除</button>
                            )}
                        </div>

                        <div className="pl-4 space-y-6">
                            {sectionFiles.map(file => (
                                <div key={file.id} className="flex gap-3 group relative">
                                    <div className="w-10 flex-shrink-0 flex flex-col items-center">
                                        <div className="w-8 h-10 border border-blue-300 bg-white shadow-sm flex items-center justify-center text-xs text-blue-500 font-bold rounded-sm">
                                            FILE
                                        </div>
                                    </div>
                                    
                                    {/* ファイル情報表示部分を修正 */}
                         <div>
                        <div className="flex items-center gap-2">
                        <button 
                        onClick={() => handleDownload(file.google_file_id)}
                        className="text-blue-600 font-bold hover:underline text-left"
                            >
                        {file.name}
                     </button>
                        {/* ★追加: 名前変更ボタン (Adminのみ) */}
                        {role === 'admin' && (
                        <button 
                        onClick={() => handleRenameFile(file.id, file.name)}
                        className="text-gray-400 hover:text-blue-600 text-xs"
                        title="名前を変更"
                            >
                                 ✏️
                            </button>
                         )}
                         </div>
                            <p className="text-gray-500 text-xs mt-1">
                                 {file.name.includes('.zip') ? '圧縮ファイル' : '資料'} {(file.size / 1024 / 1024).toFixed(2)} MB
                             </p>
                                     </div>
                                    {role === 'admin' && (
                                        <button 
                                            onClick={() => handleDeleteFile(file.id)}
                                            className="absolute right-0 top-0 text-xs text-gray-300 hover:text-red-500"
                                        >
                                            [削除]
                                        </button>
                                    )}
                                </div>
                            ))}

                            {role === 'admin' && (
                                <div className="mt-2 p-2 border border-dashed rounded bg-gray-50 inline-block text-xs">
                                    <span className="font-bold text-gray-500 mr-2">+ ファイル追加 (50MBまで):</span>
                                    <input type="file" onChange={(e) => handleUpload(e, section.id)} disabled={uploading} />
                                    {uploading && <span>送信中...</span>}
                                </div>
                            )}
                        </div>
                    </div>

                );


                




            })}
        </div>

        {role === 'admin' && (
            <button 
                onClick={handleAddSection}
                className="mt-8 w-full py-3 border-2 border-dashed border-gray-300 text-gray-500 hover:bg-gray-50 font-bold rounded"
            >
                + 新しいセクションを追加
            </button>
        )}
      </div>

      <div className="w-64 flex-shrink-0 hidden md:block">
        <div className="border rounded shadow-sm bg-white overflow-hidden">
            <div className="bg-[#eaf9e3] px-3 py-2 border-b border-[#8bc34a] font-bold text-[#336633] flex items-center gap-2">
                <span>📖</span> {content.title}
            </div>
            <div className="p-2">
                <ul className="text-xs space-y-2">
                    <li className="flex items-start gap-1 text-gray-600">
                        <span className="text-orange-400">▶</span> 
                        <span className="font-bold">{content.title}</span>
                    </li>
                </ul>
            </div>
        </div>
        
        <div className="mt-4">
            <Link href={`/courses/${params.id}`} className="text-blue-600 hover:underline text-xs">
                ←ひとつ前に戻る
            </Link>
        </div>
      </div>
    </div>
  );
}