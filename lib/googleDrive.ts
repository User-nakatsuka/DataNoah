import { google } from 'googleapis';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function getDriveClient() {
  // DBからリフレッシュトークンを取得
  const { data } = await supabase
    .from('system_settings')
    .select('value')
    .eq('key', 'google_refresh_token')
    .single();

  if (!data) throw new Error('Google Drive not connected');

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );

  oauth2Client.setCredentials({
    refresh_token: data.value
  });

  // 自動でアクセストークンを再取得してくれる
  return google.drive({ version: 'v3', auth: oauth2Client });
}