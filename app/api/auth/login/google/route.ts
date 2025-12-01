import { NextResponse } from 'next/server';
import { google } from 'googleapis';

export async function GET() {
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    `${process.env.NEXT_PUBLIC_BASE_URL}/api/auth/callback/google`
  );

  const scopes = [
    'https://www.googleapis.com/auth/drive.file', // アプリが作成したファイルのみ操作可能（安全）
    // もし既存の全ファイルを見たいなら 'https://www.googleapis.com/auth/drive'
  ];

  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline', // リフレッシュトークン取得に必須
    scope: scopes,
    prompt: 'consent' // 毎回承認画面を出して確実にリフレッシュトークンをもらう
  });

  return NextResponse.redirect(url);
}