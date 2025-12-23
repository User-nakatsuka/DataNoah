import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { id, title, term, instructor, return_deadline, total_quantity, image_data } = body;

    // 現在のデータを取得（在庫計算のため）
    const { data: current } = await supabase.from('textbooks').select('total_quantity, available_quantity').eq('id', id).single();
    
    if (!current) throw new Error('Textbook not found');

    // 冊数が変更された場合、在庫数も調整する
    // (例: 全体5→6に増えたら、在庫も1増やす)
    const quantityDiff = total_quantity - current.total_quantity;
    const newAvailable = current.available_quantity + quantityDiff;

    const updates: any = {
      title,
      term,
      instructor,
      return_deadline,
      total_quantity,
      available_quantity: newAvailable
    };

    // 画像が変更された場合のみ更新
    if (image_data !== undefined) {
      updates.image_data = image_data;
    }

    const { error } = await supabase.from('textbooks').update(updates).eq('id', id);

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}