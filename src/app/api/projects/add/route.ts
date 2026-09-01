import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

/**
 * POST /api/projects/add
 * Body: multipart/form-data
 *   title, description, markdown (synopsis), repo_url, live_url, tech_stack (JSON array string), cover (File)
 *
 * - Authenticates the caller via Supabase session cookie
 * - Uploads thumbnail to Supabase Storage (project-thumbnails bucket)
 * - Inserts project row in DB (RLS enforces user_id = auth.uid())
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();

  // 1. Verify user is logged in
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized. Please login first.' }, { status: 401 });
  }

  // 2. Parse multipart form data
  const formData = await request.formData();
  const title = formData.get('title') as string;
  const description = formData.get('description') as string;
  const repoUrl = (formData.get('repo_url') as string) || null;
  const liveUrl = (formData.get('live_url') as string) || null;
  const techStackRaw = (formData.get('tech_stack') as string) || '[]';
  const coverFile = formData.get('cover') as File | null;

  // Parse tech_stack — sent as comma-separated string or JSON array
  let techStack: string[] = [];
  try {
    techStack = JSON.parse(techStackRaw);
  } catch {
    techStack = techStackRaw.split(',').map(s => s.trim()).filter(Boolean);
  }

  if (!title || !description) {
    return NextResponse.json({ error: 'Title and description are required.' }, { status: 400 });
  }

  // 3. Upload thumbnail to Supabase Storage (if provided)
  let thumbnailUrl: string | null = null;
  if (coverFile && coverFile.size > 0) {
    const fileExt = coverFile.name.split('.').pop();
    const fileName = `${user.id}/${Date.now()}.${fileExt}`;
    const fileBuffer = await coverFile.arrayBuffer();

    const { error: uploadError } = await supabase.storage
      .from('project-thumbnails')
      .upload(fileName, fileBuffer, {
        contentType: coverFile.type,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json({ error: `Thumbnail upload failed: ${uploadError.message}` }, { status: 500 });
    }

    // Get public URL
    const { data: publicUrlData } = supabase.storage
      .from('project-thumbnails')
      .getPublicUrl(fileName);
    thumbnailUrl = publicUrlData.publicUrl;
  }

  // 4. Insert project row — RLS enforces user_id = auth.uid()
  const { data: project, error: insertError } = await supabase
    .from('projects')
    .insert({
      user_id: user.id,
      title,
      description,
      tech_stack: techStack,
      repo_url: repoUrl,
      live_url: liveUrl,
      thumbnail_url: thumbnailUrl,
    })
    .select()
    .single();

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  return NextResponse.json({ message: 'Project created successfully!', project });
}