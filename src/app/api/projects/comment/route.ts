import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

// GET all comments for a task
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const task_id = searchParams.get('task_id');
  if (!task_id) return NextResponse.json({ error: 'Missing task_id' }, { status: 400 });
  const { data, error } = await supabase.from('comments').select('*').eq('task_id', task_id).order('created_at');
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ comments: data });
}

// POST create a new comment
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const body = await request.json();
  const { task_id, user_id, content, parent_comment_id } = body;
  if (!task_id || !user_id || !content) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  const { data, error } = await supabase.from('comments').insert([{ task_id, user_id, content, parent_comment_id }]).select();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ comment: data[0] });
}

// PATCH update a comment
export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const body = await request.json();
  const { id, content } = body;
  if (!id || !content) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  const { data, error } = await supabase.from('comments').update({ content }).eq('id', id).select();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ comment: data[0] });
}

// DELETE a comment
export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  const { error } = await supabase.from('comments').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}