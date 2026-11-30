'use server';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';

export async function saveProfile(form: FormData) {
  const { supabase, profile } = await requireUser();
  const full_name = String(form.get('full_name') ?? '').trim().slice(0, 200);
  const phone = String(form.get('phone') ?? '').trim().slice(0, 40);
  const { error } = await supabase.from('profiles').update({ full_name: full_name || null, phone: phone || null }).eq('id', profile.id);
  redirect('/account?' + (error ? 'error=' + encodeURIComponent('Couldn’t save.') : 'ok=' + encodeURIComponent('Saved.')));
}

export async function changePassword(form: FormData) {
  const { supabase } = await requireUser();
  const password = String(form.get('password') ?? '');
  const confirm = String(form.get('confirm') ?? '');
  if (password.length < 10) redirect('/account?error=' + encodeURIComponent('Use at least 10 characters.'));
  if (password !== confirm) redirect('/account?error=' + encodeURIComponent('Those passwords don’t match.'));
  const { error } = await supabase.auth.updateUser({ password });
  redirect('/account?' + (error ? 'error=' + encodeURIComponent(error.message) : 'ok=' + encodeURIComponent('Password updated.')));
}
