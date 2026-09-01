import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

// GET all boards for a project
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const project_id = searchParams.get('project_id');
  if (!project_id) return NextResponse.json({ error: 'Missing project_id' }, { status: 400 });
  const { data, error } = await supabase.from('boards').select('*').eq('project_id', project_id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ boards: data });
}

// POST create a new board
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const body = await request.json();
  const { project_id, name } = body;
  if (!project_id || !name) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  const { data, error } = await supabase.from('boards').insert([{ project_id, name }]).select();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ board: data[0] });
}

// PATCH update a board
export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const body = await request.json();
  const { id, name } = body;
  if (!id || !name) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  const { data, error } = await supabase.from('boards').update({ name }).eq('id', id).select();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ board: data[0] });
}

// DELETE a board
export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  const { error } = await supabase.from('boards').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}