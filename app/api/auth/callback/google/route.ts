import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import { createClient } from '@supabase/supabase-js';

// ★ここ修正: SERVICE_ROLE_KEY を使う
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY! 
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

  try {
    // コードをトークンに交換
    const { tokens } = await oauth2Client.getToken(code);

    // refresh_tokenがある場合のみ保存
    if (tokens.refresh_token) {
      const { error } = await supabase.from('system_settings').upsert({ 
        key: 'google_refresh_token', 
        value: tokens.refresh_token 
      });
      
      if (error) {
        console.error("DB保存エラー:", error);
        return NextResponse.json({ error: 'Database error' }, { status: 500 });
      }
    }

    return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL}/admin/settings?status=connected`);
    
  } catch (error: any) {
    console.error("認証エラー:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}