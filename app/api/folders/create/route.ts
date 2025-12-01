import { NextResponse } from 'next/server';
import { getDriveClient } from '@/lib/googleDrive';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// あなたのマスターフォルダID (ここに全ての講義フォルダが入る)
const MASTER_FOLDER_ID = '1EdIgYijxCwFtNpWR8Zk37DLKVsZUpCkf';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    //const { name, course_code, instructor, color } = body;
       // ★ icon_data を受け取るように追加
    const { name, course_code, instructor, color, icon_data } = body;

    const drive = await getDriveClient();

    // 1. Google Driveにフォルダを作成 (親を指定！)
    const driveRes = await drive.files.create({
      requestBody: {
        name: `${course_code || ''} ${name}`,
        mimeType: 'application/vnd.google-apps.folder',
        parents: [MASTER_FOLDER_ID] // ★ここ重要：このIDの中にフォルダを作る
      },
      fields: 'id',
    });
    
    const googleFolderId = driveRes.data.id;

    // 2. Supabaseにメタデータを保存
       const { data, error } = await supabase.from('folders').insert({
      name,
      course_code,
      instructor,
      color,      // 自由なカラーコードが入ります
      icon_data,  // 画像データ(Base64)が入ります
      google_folder_id: driveRes.data.id
    }).select();

    if (error) throw error;

    return NextResponse.json({ success: true, folder: data[0] });

  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}