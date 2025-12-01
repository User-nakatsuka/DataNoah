import { NextResponse } from 'next/server';
import { getDriveClient } from '@/lib/googleDrive';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(request: Request) {
  try {
    const { id } = await request.json(); // Supabase上のフォルダID
    console.log("削除プロセス開始 ID:", id);

    // 1. まずDBから削除対象の情報を取得
    const { data: folder, error: fetchError } = await supabase
      .from('folders')
      .select('google_folder_id')
      .eq('id', id)
      .single();

    if (fetchError || !folder) {
      // そもそもDBにないなら成功扱いでOK
      return NextResponse.json({ success: true, message: 'Already deleted in DB' });
    }

    // 2. Google Driveから削除 (ここを修正！)
    try {
      const drive = await getDriveClient();
      await drive.files.delete({
        fileId: folder.google_folder_id
      });
      console.log("Google Driveフォルダ削除成功");
    } catch (e: any) {
      // ★ここがポイント
      // エラーが起きても「無視」して次に進みます。
      // (手動で消した場合や、権限エラーなどの場合でも、システム上からは消すため)
      console.warn("Google Driveからの削除をスキップしました (既にない可能性があります):", e.message);
    }

    // 3. DB上の「中身のファイル」を削除
    const { error: filesDeleteError } = await supabase
      .from('files')
      .delete()
      .eq('folder_id', id);

    if (filesDeleteError) {
      console.error("ファイル情報削除エラー:", filesDeleteError);
      // ここで止まっても良いが、フォルダ削除も試みる
    }

    // 4. DB上の「フォルダ」を削除
    const { error: folderDeleteError } = await supabase
      .from('folders')
      .delete()
      .eq('id', id);

    if (folderDeleteError) {
      throw new Error(`DBフォルダ削除エラー: ${folderDeleteError.message}`);
    }

    return NextResponse.json({ success: true });

  } catch (error: any) {
    console.error("API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}