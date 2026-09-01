import { NextRequest, NextResponse } from 'next/server';
import { createClient, createAdminClient } from '@/utils/supabase/server';

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const body = await req.json();
  const { email, password, name, username, phone, bio, aishe, degree, rollNo, type } = body;

  const role = type === 'institute' ? 'institute' : 'student';
  const userMetadata = {
    full_name: name,
    username,
    phone,
    bio,
    aishe,
    degree,
    rollNo,
    role,
  };

  // 1. Try creating user via Admin API (bypasses Supabase SMTP email rate limit & auto-confirms email)
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const adminSupabase = createAdminClient();
      const { data: adminData, error: adminError } = await adminSupabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: userMetadata,
      });

      if (!adminError && adminData.user) {
        // Automatically sign in to set auth cookies in response
        await supabase.auth.signInWithPassword({ email, password });
        return NextResponse.json({
          message: 'Registration successful!',
          user: adminData.user,
        });
      }

      // If user already exists via admin call
      if (adminError && adminError.message.includes('already registered')) {
        return NextResponse.json({ error: 'User already exists with this email' }, { status: 400 });
      }
    } catch (adminErr) {
      console.warn('Admin user creation fallback:', adminErr);
    }
  }

  // 2. Fallback to standard signUp
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: userMetadata,
    },
  });

  if (error) {
    if (error.message.toLowerCase().includes('rate limit')) {
      return NextResponse.json({
        error: 'Email rate limit exceeded by Supabase free SMTP. Go to Supabase Dashboard -> Auth -> Providers -> Email and turn OFF "Confirm email".',
      }, { status: 429 });
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({
    message: 'Registration successful. Check your email for verification.',
    user: data.user,
  });
}
