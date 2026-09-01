import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

/**
 * GET /api/projects
 *   ?id=<user_id>&type=recent  → own projects (for profile page)
 *   (no params)                → all projects (for public listing)
 */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('id');
  const type = searchParams.get('type'); // 'recent' = only owner's, limited to 6

  let query = supabase
    .from('projects')
    .select('id, user_id, title, description, tech_stack, repo_url, live_url, thumbnail_url, view_count, created_at')
    .order('created_at', { ascending: false });

  // If a user_id is provided, filter to only that user's projects
  if (userId) {
    query = query.eq('user_id', userId);
  }

  // Limit to 6 most recent for profile dashboard widget
  if (type === 'recent') {
    query = query.limit(6);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Support both response shapes the UI expects
  return NextResponse.json({ data, projects: data });
}