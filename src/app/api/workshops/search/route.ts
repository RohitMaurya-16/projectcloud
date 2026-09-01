import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const keyword = (searchParams.get('keyword') || '').trim();

  if (!keyword) {
    return NextResponse.json({ filteredWorkshops: [] });
  }

  const { data, error } = await supabase
    .from('events')
    .select(`
      id, title, description, event_type, date, location_or_link, created_at,
      profiles:institute_id ( full_name, avatar_url )
    `)
    .or(`title.ilike.%${keyword}%,description.ilike.%${keyword}%`)
    .order('created_at', { ascending: false })
    .limit(30);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const formatted = (data || []).map(event => ({
    id: event.id,
    workshop_id: event.id,
    title: event.title,
    description: event.description || '',
    category: event.event_type || 'workshop',
    date: event.date,
    created_at: event.created_at,
    link: event.location_or_link || '',
    author: (event.profiles as any)?.full_name || 'Institute',
    cover: null,
  }));

  return NextResponse.json({ filteredWorkshops: formatted, data: formatted });
}
