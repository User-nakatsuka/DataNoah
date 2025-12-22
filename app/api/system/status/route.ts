import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// 管理者権限でDBを見る
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET() {
  try {
    // google_refresh_token というキーが存在するかだけチェック
    const { data } = await supabase
      .from('system_settings')
      .select('key')
      .eq('key', 'google_refresh_token')
      .single();

    // データがあれば true (接続済み)、なければ false
    return NextResponse.json({ connected: !!data });
  } catch (error) {
    return NextResponse.json({ connected: false });
  }
}