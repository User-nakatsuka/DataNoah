import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

export async function POST(request: Request) {
  try {
    const { content_id, title } = await request.json();
    
    const { data, error } = await supabase
      .from('content_sections')
      .insert({ content_id, title })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json({ success: true, section: data });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}