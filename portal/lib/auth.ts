import { redirect } from 'next/navigation';
import { cache } from 'react';
import { createClient } from './supabase/server';
import type { Profile } from './types';

/** The signed-in user's profile, or null. Cached per request. */
export const getSession = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) return { supabase, profile: null as Profile | null };
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', uid).single<Profile>();
  return { supabase, profile: profile ?? null };
});

export async function requireUser() {
  const s = await getSession();
  if (!s.profile) redirect('/login');
  return s as { supabase: typeof s.supabase; profile: Profile };
}

export async function requireApproved() {
  const s = await requireUser();
  if (s.profile.status !== 'approved' && s.profile.role !== 'admin') redirect('/dashboard');
  return s;
}

export async function requireAdmin() {
  const s = await requireUser();
  if (s.profile.role !== 'admin') redirect('/dashboard');
  return s;
}

export function isApproved(p: Profile | null) {
  return !!p && (p.status === 'approved' || p.role === 'admin');
}
