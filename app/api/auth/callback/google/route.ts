import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');

  if (!code) return NextResponse.json({ error: 'No code' }, { status: 400 });

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    `${process.env.NEXT_PUBLIC_BASE_URL}/api/auth/callback/google`
  );

  // コードをトークンに交換
  const { tokens } = await oauth2Client.getToken(code);

  // 重要: refresh_tokenがある場合のみ保存
  if (tokens.refresh_token) {
    await supabase.from('system_settings').upsert({ 
      key: 'google_refresh_token', 
      value: tokens.refresh_token 
    });
  }

  //return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL}/admin?status=connected`);
  // ↓ ここに /settings を書き足してください
  return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL}/admin/settings?status=connected`);
}