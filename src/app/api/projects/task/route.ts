import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

// GET all tasks for a column
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const column_id = searchParams.get('column_id');
  if (!column_id) return NextResponse.json({ error: 'Missing column_id' }, { status: 400 });
  const { data, error } = await supabase.from('tasks').select('*').eq('column_id', column_id).order('order');
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ tasks: data });
}

// POST create a new task
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const body = await request.json();
  const { column_id, title, description, assigned_user_id, order } = body;
  if (!column_id || !title || order === undefined) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  const { data, error } = await supabase.from('tasks').insert([{ column_id, title, description, assigned_user_id, order }]).select();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ task: data[0] });
}

// PATCH update a task
export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const body = await request.json();
  const { id, title, description, assigned_user_id, order, column_id } = body;
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  const updateFields: any = {};
  if (title !== undefined) updateFields.title = title;
  if (description !== undefined) updateFields.description = description;
  if (assigned_user_id !== undefined) updateFields.assigned_user_id = assigned_user_id;
  if (order !== undefined) updateFields.order = order;
  if (column_id !== undefined) updateFields.column_id = column_id;
  const { data, error } = await supabase.from('tasks').update(updateFields).eq('id', id).select();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ task: data[0] });
}

// DELETE a task
export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  const { error } = await supabase.from('tasks').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}