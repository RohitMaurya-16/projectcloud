import { redirect } from 'next/navigation'

export async function GET(request) {
  // Supabase bypassed: always redirect to home
  redirect('/');
}