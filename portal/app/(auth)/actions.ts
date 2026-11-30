'use server';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { createClient } from '@/lib/supabase/server';

async function origin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '');
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host');
  const proto = h.get('x-forwarded-proto') ?? 'https';
  return `${proto}://${host}`;
}

function safeNext(n: FormDataEntryValue | null) {
  const s = typeof n === 'string' ? n : '';
  return s.startsWith('/') && !s.startsWith('//') ? s : '/dashboard';
}

const q = (o: Record<string, string>) => '?' + new URLSearchParams(o).toString();

export async function signIn(form: FormData) {
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  const password = String(form.get('password') ?? '');
  const next = safeNext(form.get('next'));
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect('/login' + q({ error: 'That email and password don’t match.', email, next }));
  redirect(next);
}

export async function magicLink(form: FormData) {
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  const next = safeNext(form.get('next'));
  if (!email) redirect('/login' + q({ error: 'Enter your email first.' }));
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: `${await origin()}/auth/confirm?next=${encodeURIComponent(next)}` },
  });
  // Same message either way so the form can't be used to check who has an account.
  if (error && !/not found|signups not allowed/i.test(error.message)) {
    redirect('/login' + q({ error: error.message, email }));
  }
  redirect('/login' + q({ ok: `If ${email} has an account, a sign-in link is on its way.`, email }));
}

export async function signUp(form: FormData) {
  const full_name = String(form.get('full_name') ?? '').trim();
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  const password = String(form.get('password') ?? '');
  if (!full_name || !email) redirect('/signup' + q({ error: 'Name and email are required.', email, full_name }));
  if (password.length < 10) redirect('/signup' + q({ error: 'Use at least 10 characters for your password.', email, full_name }));
  if (form.get('agree') !== 'on') redirect('/signup' + q({ error: 'Please accept the terms to continue.', email, full_name }));

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name },
      emailRedirectTo: `${await origin()}/auth/confirm?next=/questionnaire`,
    },
  });
  if (error) redirect('/signup' + q({ error: error.message, email, full_name }));
  if (data.session) redirect('/questionnaire'); // email confirmation turned off
  redirect('/login' + q({ ok: `Check ${email} to confirm your account, then complete your investor profile.`, email }));
}

export async function forgotPassword(form: FormData) {
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await origin()}/auth/confirm?next=/account%3Freset%3D1`,
  });
  redirect('/forgot' + q({ ok: `If ${email} has an account, a reset link is on its way.` }));
}
