import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

/**
 * GET /api/projects/get-project?id=<project_id>
 * Returns a single project by its UUID.
 * Also records a view event in profile_views (analytics).
 * Public — no auth required.
 */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get('id');

  if (!projectId) {
    return NextResponse.json({ error: 'Missing project id' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('projects')
    .select(`
      id,
      user_id,
      title,
      description,
      tech_stack,
      repo_url,
      live_url,
      thumbnail_url,
      view_count,
      created_at,
      profiles:user_id ( full_name, avatar_url )
    `)
    .eq('id', projectId)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message || 'Not found' }, { status: 404 });
  }

  // Record a view (fire-and-forget — don't block the response)
  const { data: { user } } = await supabase.auth.getUser();
  supabase
    .from('profile_views')
    .insert({ project_id: projectId, viewer_id: user?.id ?? null })
    .then(() => {});

  return NextResponse.json({ data });
}

/**
 * DELETE /api/projects/get-project?id=<project_id>
 * Deletes a project. RLS ensures only the owner can delete.
 */
export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get('id');

  if (!projectId) {
    return NextResponse.json({ error: 'Missing project id' }, { status: 400 });
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('id', projectId)
    .eq('user_id', user.id); // Belt-and-suspenders: even though RLS enforces this

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ message: 'Project deleted successfully' });
}
