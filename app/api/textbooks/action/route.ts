import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

export async function POST(request: Request) {
  try {
    const { rental_id, action, textbook_id } = await request.json();
    
    // 現在の状況を取得
    const { data: rental } = await supabase.from('rentals').select('*, textbooks(*)').eq('id', rental_id).single();
    if (!rental) throw new Error('Rental not found');

    let newStatus = rental.status;
    let mailSubject = '';
    let mailBody = '';

    // --- アクション分岐 ---

    if (action === 'approve') {
      // ★在庫チェック & 減算
      if (rental.textbooks.available_quantity <= 0) {
          throw new Error('在庫が0冊のため承認できません');
      }
      
      // 在庫を1減らす
      await supabase.from('textbooks').update({ 
        available_quantity: rental.textbooks.available_quantity - 1 
      }).eq('id', textbook_id);
      
      newStatus = 'approved';
      mailSubject = '【承認】教科書の貸出が承認されました';
      mailBody = `教科書「${rental.textbooks.title}」の貸出が承認されました。\n受け取りに来てください。`;

    } else if (action === 'return') {
      // ★在庫を1戻す (まだ返却済みになっていない場合のみ)
      if (rental.status === 'approved') {
          await supabase.from('textbooks').update({ 
            available_quantity: rental.textbooks.available_quantity + 1 
          }).eq('id', textbook_id);
      }
      
      newStatus = 'returned';
      // 返却時はメールを送らない設定

    } else if (action === 'reject') {
      newStatus = 'rejected';
      mailSubject = '【却下】貸出申請が却下されました';
      mailBody = `教科書「${rental.textbooks.title}」の申請は却下されました。`;
    }

    // ステータス更新
    await supabase.from('rentals').update({ status: newStatus }).eq('id', rental_id);

    // 学生へメール通知
    if (mailSubject && process.env.GMAIL_USER) {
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