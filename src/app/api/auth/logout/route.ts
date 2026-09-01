import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

export async function POST() {
  // ✅ await createClient()
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.json({ message: 'Successfully signed out' });
}
