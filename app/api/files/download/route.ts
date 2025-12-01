import { NextResponse } from 'next/server';
import { getDriveClient } from '@/lib/googleDrive';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const fileId = searchParams.get('fileId');

  if (!fileId) return new NextResponse('Missing fileId', { status: 400 });

  try {
    // 1. DBからファイル名を取得する (これが重要)
    const { data: fileRecord } = await supabase
      .from('files')
      .select('name')
      .eq('google_file_id', fileId)
      .single();
    
    // DBになければデフォルト名
    const filename = fileRecord?.name || 'downloaded_file';

    // 2. Google Driveからストリーム取得
    const drive = await getDriveClient();
    const response = await drive.files.get(
      { fileId: fileId, alt: 'media' },
      { responseType: 'stream' }
    );

    // 3. 日本語ファイル名対応のヘッダーを作成
    const headers = new Headers();
    // ここがファイル名を決定する魔法の呪文です
    headers.set('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
    headers.set('Content-Type', response.headers['content-type'] || 'application/octet-stream');

    // @ts-ignore
    return new NextResponse(response.data, { headers });

  } catch (error) {
    console.error(error);
    return new NextResponse('Error downloading file', { status: 500 });
  }
}