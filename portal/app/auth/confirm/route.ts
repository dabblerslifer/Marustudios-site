import { type EmailOtpType } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Landing point for every emailed link: sign-up confirmation, magic link, password reset.
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const token_hash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type') as EmailOtpType | null;
  const code = url.searchParams.get('code');
  const rawNext = url.searchParams.get('next') ?? '/dashboard';
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/dashboard';

  const supabase = await createClient();
  let error: { message: string } | null = null;
  if (token_hash && type) ({ error } = await supabase.auth.verifyOtp({ type, token_hash }));
  else if (code) ({ error } = await supabase.auth.exchangeCodeForSession(code));
  else error = { message: 'missing token' };

  if (error) {
    return NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent('That link has expired or was already used. Request a new one.')}`, url.origin),
    );
  }
  return NextResponse.redirect(new URL(type === 'recovery' ? '/account?reset=1' : next, url.origin));
}
