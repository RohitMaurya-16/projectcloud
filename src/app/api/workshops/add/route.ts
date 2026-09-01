import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

export async function POST(req: NextRequest) {
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized. Please login first.' }, { status: 401 });
  }

  const contentType = req.headers.get('content-type') || '';
  let title = '';
  let description = '';
  let link = '';
  let event_type = 'workshop';
  let date = new Date().toISOString();

  if (contentType.includes('multipart/form-data')) {
    const formData = await req.formData();
    title = (formData.get('title') as string) || '';
    description = (formData.get('description') as string) || '';
    link = (formData.get('link') as string) || '';
    event_type = (formData.get('event_type') as string) || 'workshop';
    if (formData.get('date')) {
      date = new Date(formData.get('date') as string).toISOString();
    }
  } else {
    const body = await req.json().catch(() => ({}));
    title = body.title || '';
    description = body.description || '';
    link = body.link || '';
    event_type = body.event_type || 'workshop';
    if (body.date) date = new Date(body.date).toISOString();
  }

  if (!title || !description) {
    return NextResponse.json({ error: 'Title and description are required.' }, { status: 400 });
  }

  const { data: event, error: insertError } = await supabase
    .from('events')
    .insert({
      institute_id: user.id,
      title,
      description,
      event_type: ['seminar', 'workshop', 'other'].includes(event_type) ? event_type : 'workshop',
      date,
      location_or_link: link,
    })
    .select()
    .single();

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  return NextResponse.json({ message: 'Workshop created successfully!', workshop: event }, { status: 201 });
}