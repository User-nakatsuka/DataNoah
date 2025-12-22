import { google } from 'googleapis';
import { createClient } from '@supabase/supabase-js';

// ★ここ修正: SERVICE_ROLE_KEY を使う
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function getDriveClient() {
  // DBからリフレッシュトークンを取得
  const { data, error } = await supabase
    .from('system_settings')
    .select('value')
    .eq('key', 'google_refresh_token')
    .single();

  if (error || !data) {
    console.error("Token取得エラー:", error);
    throw new Error('Google Drive not connected (No token found)');
  }

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );

  oauth2Client.setCredentials({
    refresh_token: data.value
  });

  return google.drive({ version: 'v3', auth: oauth2Client });
}