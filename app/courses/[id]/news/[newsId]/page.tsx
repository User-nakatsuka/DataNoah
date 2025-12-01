'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { useParams } from 'next/navigation';
import Link from 'next/link';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function NewsDetail() {
  const params = useParams();
  const [news, setNews] = useState<any>(null);

  useEffect(() => {
    const fetchNews = async () => {
      const { data } = await supabase
        .from('course_news')
        .select('*')
        .eq('id', params.newsId)
        .single();
      setNews(data);
    };
    fetchNews();
  }, [params.newsId]);

  if (!news) return <div className="p-10">Loading...</div>;

  return (
    <div className="p-6 max-w-4xl mx-auto bg-white min-h-screen">
      <div className="mb-4">
         <Link href={`/courses/${params.id}`} className="text-blue-700 font-bold hover:underline">
             &lt; Back to Course
         </Link>
      </div>

      <div className="border rounded shadow-sm p-8">
        <div className="border-b pb-4 mb-4">
            <h1 className="text-2xl font-bold text-blue-800 mb-2">{news.title}</h1>
            <p className="text-sm text-gray-500">
                Posted: {new Date(news.created_at).toLocaleString()}
            </p>
        </div>
        <div className="text-gray-800 whitespace-pre-wrap leading-relaxed">
            {news.body}
        </div>
      </div>
    </div>
  );
}