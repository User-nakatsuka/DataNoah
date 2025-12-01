import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { id, name, course_code, instructor, color, icon_data } = body;

    // 更新用のデータオブジェクトを作成
    const updates: any = {
      name,
      course_code,
      instructor,
      color,
    };

    // 画像が送信された場合のみ、画像データも更新する
    // (画像を変更しない場合は undefined で送られてくる想定)
    if (icon_data !== undefined) {
      updates.icon_data = icon_data;
    }

    const { error } = await supabase
      .from('folders')
      .update(updates)
      .eq('id', id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}