import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer'; // メール用

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

export async function POST(request: Request) {
  try {
    const { textbook_id, user_email } = await request.json();

    // 1. 教科書情報を取得（メール本文用）
    const { data: textbook } = await supabase.from('textbooks').select('title').eq('id', textbook_id).single();

    // 2. 申請データを保存
    const { error } = await supabase.from('rentals').insert({
      textbook_id,
      user_email,
      status: 'pending'
    });

    if (error) throw error;

    // 3. 管理者へメール通知 (ここを追加)
    if (process.env.GMAIL_USER) {
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASS },
        });

        await transporter.sendMail({
            from: `"DataNoah System" <${process.env.GMAIL_USER}>`,
            to: process.env.GMAIL_USER, // 管理者自身に送る
            subject: `【貸出申請】${textbook?.title}`,
            text: `以下のユーザーから教科書の貸出申請がありました。\n\n申請者: ${user_email}\n教科書: ${textbook?.title}\n\n管理パネルから承認または却下を行ってください。`,
        });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}