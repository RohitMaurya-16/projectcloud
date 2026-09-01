import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

/**
 * GET /api/projects/search?keyword=<term>
 * Universal search across ALL projects by title, description, or tech_stack.
 * Public — no auth required.
 */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const keyword = (searchParams.get('keyword') || '').trim();

  if (!keyword) {
    return NextResponse.json({ data: [] });
  }

  // Use Supabase full-text / ilike search across title, description, tech_stack
  const { data, error } = await supabase
    .from('projects')
    .select('id, user_id, title, description, tech_stack, thumbnail_url, view_count, created_at')
    .or(`title.ilike.%${keyword}%,description.ilike.%${keyword}%`)
    .order('created_at', { ascending: false })
    .limit(30);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}
