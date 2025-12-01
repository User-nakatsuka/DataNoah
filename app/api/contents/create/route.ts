import { NextResponse } from 'next/server';
import { getDriveClient } from '@/lib/googleDrive';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

export async function POST(request: Request) {
  try {
    const { folder_id, parent_google_id, title, description } = await request.json();

    // 1. Google Driveにサブフォルダを作成
    const drive = await getDriveClient();
    const driveRes = await drive.files.create({
      requestBody: {
        name: title,
        mimeType: 'application/vnd.google-apps.folder',
        parents: [parent_google_id] // 講義フォルダの中に作る
      },
      fields: 'id',
    });

    // 2. DBに保存
    const { error } = await supabase.from('course_contents').insert({
      folder_id,
      title,
      description,
      google_folder_id: driveRes.data.id
    });

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}