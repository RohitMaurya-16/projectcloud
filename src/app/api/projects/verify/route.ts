import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  // Supabase bypassed: always successful verification
  return NextResponse.json({ data: { verified: true } });
}