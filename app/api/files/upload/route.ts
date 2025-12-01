import { NextResponse } from 'next/server';
import { getDriveClient } from '@/lib/googleDrive';
import { createClient } from '@supabase/supabase-js';
import { Readable } from 'stream';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
 

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const folderId = formData.get('folder_id') as string; // DB上のフォルダID
    const sectionId = formData.get('section_id') as string;
    //    const formData = await request.formData();
    // const file = formData.get('file') as File;
    // const folderId = formData.get('folder_id') as string;
    const googleFolderId = formData.get('google_folder_id') as string; 
    
    // ★追加: どの単元(コンテンツ)に紐づくか
    const contentId = formData.get('content_id') as string;

    if (!file) return NextResponse.json({ error: 'No file' }, { status: 400 });

    const drive = await getDriveClient();
    
    // FileオブジェクトをNode.jsのStreamに変換
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const stream = new Readable();
    stream.push(buffer);
    stream.push(null);
    

    

    // 1. Google Driveへアップロード
    const driveResponse = await drive.files.create({
      requestBody: {
        name: file.name,
       // parents: ['1EdIgYijxCwFtNpWR8Zk37DLKVsZUpCkf'] // 必要ならDrive上の特定のフォルダIDを指定
      },
      media: {
        mimeType: file.type,
        body: stream,
      },
      fields: 'id, name, size, mimeType',
    });

    const gFile = driveResponse.data;
    

    // 2. DBへメタデータ保存
    const { error } = await supabase.from('files').insert({
      name: gFile.name,
      folder_id: folderId || null,
      content_id: contentId || null, // ★ここ追加
      section_id: sectionId || null, // ★ここを追加
      google_file_id: gFile.id,
      size: gFile.size ? Number(gFile.size) : 0,
      mime_type: gFile.mimeType
    });

    if (error) throw error;

    return NextResponse.json({ success: true, file: gFile });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}