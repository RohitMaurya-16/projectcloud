import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type');
  const limit = searchParams.get('limit');
  const id = searchParams.get('id');
  const activeOnly = searchParams.get('activeOnly') === 'true';

  let query = supabase
    .from('events')
    .select(`
      id,
      title,
      description,
      event_type,
      date,
      location_or_link,
      created_at,
      profiles:institute_id ( full_name, avatar_url )
    `)
    .order('date', { ascending: false });

  if (id) {
    query = query.eq('institute_id', id);
  }

  if (activeOnly) {
    query = query.gte('date', new Date().toISOString());
  }

  if (type === 'recent' || limit) {
    query = query.limit(Number(limit) || 6);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const now = new Date();

  const workshops = (data || []).map(event => {
    const eventDate = event.date ? new Date(event.date) : null;
    const isExpired = eventDate ? eventDate < now : false;

    return {
      id: event.id,
      workshop_id: event.id,
      title: event.title,
      description: event.description || '',
      category: event.event_type || 'workshop',
      date: event.date,
      created_at: event.created_at,
      link: event.location_or_link || '',
      author: (event.profiles as any)?.full_name || 'Institute',
      isExpired,
      cover: null,
    };
  });

  return NextResponse.json({ workshops, data: workshops });
}