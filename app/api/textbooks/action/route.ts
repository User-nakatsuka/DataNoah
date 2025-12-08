import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

export async function POST(request: Request) {
  try {
    const { rental_id, action, textbook_id } = await request.json();
    // action: 'approve' | 'reject' | 'return'

    // 1. レンタル情報の取得
    const { data: rental } = await supabase.from('rentals').select('*, textbooks(*)').eq('id', rental_id).single();
    if (!rental) throw new Error('Rental not found');

    let newStatus = rental.status;
    let mailSubject = '';
    let mailBody = '';

    // 2. アクション別の処理
    if (action === 'approve') {
      // 在庫チェック
      if (rental.textbooks.available_quantity <= 0) throw new Error('在庫がありません');
      
      // 在庫を減らす
      await supabase.from('textbooks').update({ 
        available_quantity: rental.textbooks.available_quantity - 1 
      }).eq('id', textbook_id);
      
      newStatus = 'approved';
      mailSubject = '【教科書貸出】申請が承認されました';
      mailBody = `教科書「${rental.textbooks.title}」の貸出が承認されました。\n指定の場所まで受け取りに来てください。\n返却期限: ${rental.textbooks.return_deadline}`;

    } else if (action === 'reject') {
      newStatus = 'rejected';
      mailSubject = '【教科書貸出】申請が却下されました';
      mailBody = `教科書「${rental.textbooks.title}」の貸出申請は却下されました。`;

    } else if (action === 'return') {
      // 在庫を戻す
      await supabase.from('textbooks').update({ 
        available_quantity: rental.textbooks.available_quantity + 1 
      }).eq('id', textbook_id);
      
      newStatus = 'returned';
      // 返却完了メールは任意（ここでは送らない）
    }

    // 3. ステータス更新
    await supabase.from('rentals').update({ status: newStatus }).eq('id', rental_id);

    // 4. メール送信 (Nodemailer)
    if ((action === 'approve' || action === 'reject') && process.env.GMAIL_USER) {
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASS },
        });
        await transporter.sendMail({
            from: `"DataNoah Library" <${process.env.GMAIL_USER}>`,
            to: rental.user_email,
            subject: mailSubject,
            text: mailBody,
        });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}