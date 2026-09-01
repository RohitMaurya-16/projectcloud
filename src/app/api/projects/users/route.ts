import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

// GET all users (students and institutes)
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data, error } = await supabase.from('profiles').select('id, full_name');
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ users: data });
}