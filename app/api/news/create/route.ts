import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer'; // 追加

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

// export async function POST(request: Request) {
//   try {
//     const { folder_id, title, body } = await request.json();
//     const { error } = await supabase.from('course_news').insert({ folder_id, title, body });
//     if (error) throw error;
//     return NextResponse.json({ success: true });
//   } catch (error: any) {
//     return NextResponse.json({ error: error.message }, { status: 500 });
//   }


// }


export async function POST(request: Request) {
  try {
    const { folder_id, title, body } = await request.json();
    
    // 1. ニュースをDBに保存
    const { error } = await supabase.from('course_news').insert({ folder_id, title, body });
    if (error) throw error;

    // --- ここからメール送信処理 ---
    
    // 2. そのコースの履修者(と管理者)のメアドを取得
    const { data: enrollments } = await supabase
        .from('course_enrollments')
        .select('user_email')
        .eq('folder_id', folder_id);
    
    // 送信先リスト作成 (重複排除)
    const recipients = enrollments?.map(e => e.user_email) || [];
    
    if (recipients.length > 0) {
        // 3. メーラーの設定
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.GMAIL_USER,
                pass: process.env.GMAIL_APP_PASS,
            },
        });

        // 4. メール送信 (BCCで一斉送信)
        await transporter.sendMail({
            from: `"DataNoah" <${process.env.GMAIL_USER}>`,
            bcc: recipients.join(', '), // BCCに設定
            subject: `[お知らせ] ${title}`,
            text: `新しいお知らせが投稿されました。\n\nタイトル: ${title}\n\n${body}\n\nログインはこちら: ${process.env.NEXT_PUBLIC_BASE_URL}`,
        });
    }
    // ---------------------------

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error(error); // エラーログ出力
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}