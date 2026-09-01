import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

// GET all columns for a board
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const board_id = searchParams.get('board_id');
  if (!board_id) return NextResponse.json({ error: 'Missing board_id' }, { status: 400 });
  const { data, error } = await supabase.from('columns').select('*').eq('board_id', board_id).order('order');
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ columns: data });
}

// POST create a new column
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const body = await request.json();
  const { board_id, name, order } = body;
  if (!board_id || !name || order === undefined) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  const { data, error } = await supabase.from('columns').insert([{ board_id, name, order }]).select();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ column: data[0] });
}

// PATCH update a column
export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const body = await request.json();
  const { id, name, order } = body;
  if (!id || !name || order === undefined) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  const { data, error } = await supabase.from('columns').update({ name, order }).eq('id', id).select();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ column: data[0] });
}

// DELETE a column
export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  const { error } = await supabase.from('columns').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}