import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

export async function POST(request: Request) {
  try {
    const { textbook_id, user_email } = await request.json();

    // 既に申請中・貸出中のものがないかチェック（1人1冊制限なら有効化）
    
    const { data: existing } = await supabase.from('rentals')
      .select('*').eq('textbook_id', textbook_id).eq('user_email', user_email)
      .in('status', ['pending', 'approved']);
    if (existing && existing.length > 0) throw new Error('既に申請中または貸出中です');
    

    const { error } = await supabase.from('rentals').insert({
      textbook_id,
      user_email,
      status: 'pending' // 最初は承認待ち
    });

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}