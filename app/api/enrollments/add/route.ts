import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

const STUDENT_DOMAIN = '@student.local';

export async function POST(request: Request) {
  try {
    const { folder_id, user_id_input } = await request.json();

    // ID入力ならメール形式に変換、メアドならそのまま
    let targetEmail = user_id_input;
    if (!user_id_input.includes('@')) {
      targetEmail = user_id_input + STUDENT_DOMAIN;
    }

    // 登録処理
    const { error } = await supabase.from('course_enrollments').insert({
      folder_id,
      user_email: targetEmail
    });

    if (error) {
        if(error.code === '23505') throw new Error('すでに登録されています');
        throw error;
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}