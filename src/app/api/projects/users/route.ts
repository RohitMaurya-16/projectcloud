import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_SUPABASE_ANON_KEY!);

// GET all users (students and institutes)
export async function GET(request: NextRequest) {
  // You may want to filter by project or group in a real app
  const { data, error } = await supabase.from('users').select('id, full_name, email');
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ users: data });
} 