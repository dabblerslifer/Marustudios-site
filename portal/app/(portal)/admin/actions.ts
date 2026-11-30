'use server';
import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { createServiceClient } from '@/lib/supabase/server';
import { tierFor } from '@/lib/tiers';

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const num = (f: FormData, k: string) => {
  const v = str(f, k).replace(/[$,\s]/g, '');
  return v === '' ? null : Number(v);
};
function back(f: FormData, msg: string, kind: 'ok' | 'error' = 'ok'): never {
  const b = str(f, 'back');
  const path = b.startsWith('/admin') ? b.split('#')[0] : '/admin';
  const hash = b.includes('#') ? '#' + b.split('#')[1] : '';
  redirect(`${path}${path.includes('?') ? '&' : '?'}${kind}=${encodeURIComponent(msg)}${hash}`);
}
const safeName = (n: string) =>
  n.normalize('NFKD').replace(/[^\w.\- ]+/g, '').replace(/\s+/g, '-').slice(-120) || 'file';

// ---------------------------------------------------------------- investors
export async function setInvestorStatus(f: FormData) {
  const { supabase } = await requireAdmin();
  const status = str(f, 'status');
  if (!['pending', 'approved', 'declined'].includes(status)) back(f, 'Unknown status', 'error');
  const { error } = await supabase
    .from('profiles')
    .update({
      status,
      approved_at: status === 'approved' ? new Date().toISOString() : null,
      admin_note: str(f, 'admin_note') || null,
    })
    .eq('id', str(f, 'id'));
  back(f, error ? error.message : `Investor marked ${status}.`, error ? 'error' : 'ok');
}

export async function setRole(f: FormData) {
  const { supabase, profile } = await requireAdmin();
  const id = str(f, 'id');
  const role = str(f, 'role') === 'admin' ? 'admin' : 'investor';
  if (id === profile.id && role !== 'admin') back(f, 'You can’t remove your own admin access.', 'error');
  const { error } = await supabase.from('profiles').update({ role, status: role === 'admin' ? 'approved' : undefined }).eq('id', id);
  back(f, error ? error.message : role === 'admin' ? 'Now an admin.' : 'Admin access removed.', error ? 'error' : 'ok');
}

// ---------------------------------------------------------------- offerings
export async function createOffering(f: FormData) {
  const { supabase } = await requireAdmin();
  const title = str(f, 'title');
  if (!title) back(f, 'Title is required.', 'error');
  const slug = (str(f, 'slug') || title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const { data, error } = await supabase
    .from('offerings')
    .insert({ title, slug, kind: str(f, 'kind') || 'Feature film', status: 'draft' })
    .select('id')
    .single();
  if (error || !data) back(f, error?.message.includes('duplicate') ? 'That web address is taken. Try another.' : error?.message ?? 'Error', 'error');
  redirect(`/admin/offerings/${data.id}?ok=${encodeURIComponent('Offering created as a draft. Only admins can see it.')}`);
}

export async function updateOffering(f: FormData) {
  const { supabase } = await requireAdmin();
  const docusign = str(f, 'docusign_url');
  if (docusign && !/^https:\/\/[a-z0-9.-]*docusign\.(net|com)\//i.test(docusign)) {
    back(f, 'The DocuSign link must be a PowerForm URL on docusign.net or docusign.com.', 'error');
  }
  const status = str(f, 'status');
  const { error } = await supabase
    .from('offerings')
    .update({
      title: str(f, 'title'),
      slug: str(f, 'slug').toLowerCase().replace(/[^a-z0-9-]+/g, '-'),
      kind: str(f, 'kind'),
      logline: str(f, 'logline') || null,
      description: str(f, 'description') || null,
      status,
      target_raise: num(f, 'target_raise'),
      budget: num(f, 'budget'),
      min_investment: num(f, 'min_investment') ?? 500,
      director: str(f, 'director') || null,
      production_company: str(f, 'production_company') || null,
      docusign_url: docusign || null,
      poster_url: str(f, 'poster_url') || null,
      sort: num(f, 'sort') ?? 0,
    })
    .eq('id', str(f, 'id'));
  back(f, error ? error.message : 'Offering saved.', error ? 'error' : 'ok');
}

export async function deleteOffering(f: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(f, 'id');
  const { count } = await supabase.from('investments').select('id', { count: 'exact', head: true }).eq('offering_id', id);
  if (count) back(f, 'This offering has funded investments. Mark it closed instead of deleting.', 'error');
  const { data: docs } = await supabase.from('documents').select('storage_path').eq('offering_id', id);
  if (docs?.length) await createServiceClient().storage.from('dataroom').remove(docs.map((d) => d.storage_path));
  await supabase.from('offerings').delete().eq('id', id);
  redirect('/admin/offerings?ok=' + encodeURIComponent('Offering deleted.'));
}

// ---------------------------------------------------------------- uploads
/**
 * Issues a one-time signed upload URL so the browser can send the file straight
 * to storage (no server size limit). Admin only.
 */
export async function prepareUpload(input: { bucket: 'dataroom' | 'media'; prefix: string; name: string }) {
  await requireAdmin();
  const prefix = input.prefix.replace(/[^a-z0-9-/]/gi, '') || 'misc';
  const path = `${prefix}/${randomUUID().slice(0, 8)}-${safeName(input.name)}`;
  const svc = createServiceClient();
  const { data, error } = await svc.storage.from(input.bucket).createSignedUploadUrl(path);
  if (error || !data) throw new Error(error?.message ?? 'Could not prepare upload');
  const publicUrl = input.bucket === 'media' ? svc.storage.from('media').getPublicUrl(path).data.publicUrl : null;
  return { path: data.path, token: data.token, publicUrl };
}

export async function registerDocument(input: {
  offeringId: string | null;
  folder: string;
  access: 'approved' | 'investors';
  name: string;
  path: string;
  size: number;
  mime: string;
}) {
  const { supabase, profile } = await requireAdmin();
  const { error } = await supabase.from('documents').insert({
    offering_id: input.offeringId || null,
    folder: input.folder.trim() || 'General',
    access: input.access === 'investors' ? 'investors' : 'approved',
    name: input.name.trim().slice(0, 200),
    storage_path: input.path,
    size_bytes: input.size,
    mime_type: input.mime || null,
    uploaded_by: profile.id,
  });
  if (error) {
    await createServiceClient().storage.from('dataroom').remove([input.path]);
    throw new Error(error.message);
  }
  revalidatePath('/admin', 'layout');
}

export async function setPoster(input: { offeringId: string; url: string }) {
  const { supabase } = await requireAdmin();
  await supabase.from('offerings').update({ poster_url: input.url }).eq('id', input.offeringId);
  revalidatePath('/admin', 'layout');
}

export async function updateDocument(f: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase
    .from('documents')
    .update({ name: str(f, 'name'), folder: str(f, 'folder') || 'General', access: str(f, 'access') === 'investors' ? 'investors' : 'approved' })
    .eq('id', str(f, 'id'));
  back(f, error ? error.message : 'Document updated.', error ? 'error' : 'ok');
}

export async function deleteDocument(f: FormData) {
  const { supabase } = await requireAdmin();
  const { data: doc } = await supabase.from('documents').select('storage_path').eq('id', str(f, 'id')).single();
  if (doc) {
    await createServiceClient().storage.from('dataroom').remove([doc.storage_path]);
    await supabase.from('documents').delete().eq('id', str(f, 'id'));
  }
  back(f, 'Document removed.');
}

// ---------------------------------------------------------------- updates
export async function postUpdate(input: {
  offeringId: string | null;
  title: string;
  body: string;
  audience: 'investors' | 'approved';
  filePath?: string | null;
  fileName?: string | null;
}) {
  const { supabase, profile } = await requireAdmin();
  if (!input.title.trim() || !input.body.trim()) throw new Error('Title and message are required.');
  const { error } = await supabase.from('updates').insert({
    offering_id: input.offeringId || null,
    title: input.title.trim(),
    body: input.body.trim(),
    audience: input.audience === 'approved' ? 'approved' : 'investors',
    file_path: input.filePath || null,
    file_name: input.fileName || null,
    created_by: profile.id,
  });
  if (error) throw new Error(error.message);
  revalidatePath('/admin', 'layout');
}

export async function deleteUpdate(f: FormData) {
  const { supabase } = await requireAdmin();
  const { data: u } = await supabase.from('updates').select('file_path').eq('id', str(f, 'id')).single();
  if (u?.file_path) await createServiceClient().storage.from('dataroom').remove([u.file_path]);
  await supabase.from('updates').delete().eq('id', str(f, 'id'));
  back(f, 'Update deleted.');
}

// ---------------------------------------------------------------- money
async function sharePct(supabase: Awaited<ReturnType<typeof requireAdmin>>['supabase'], offeringId: string, amount: number) {
  const { data: o } = await supabase.from('offerings').select('target_raise').eq('id', offeringId).single();
  return o?.target_raise ? Math.round((amount / Number(o.target_raise)) * 100 * 1e6) / 1e6 : null;
}

export async function setSubscriptionStatus(f: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(f, 'id');
  const status = str(f, 'status');
  if (!['started', 'signed', 'funded', 'cancelled'].includes(status)) back(f, 'Unknown status', 'error');
  const { data: sub } = await supabase.from('subscriptions').select('*').eq('id', id).single();
  if (!sub) back(f, 'Subscription not found', 'error');

  if (status === 'funded') {
    const { data: existing } = await supabase.from('investments').select('id').eq('subscription_id', id).maybeSingle();
    if (!existing) {
      const amount = num(f, 'amount') ?? Number(sub.amount);
      const { error } = await supabase.from('investments').insert({
        user_id: sub.user_id,
        offering_id: sub.offering_id,
        subscription_id: id,
        amount,
        tier: tierFor(amount)?.name ?? sub.tier,
        share_pct: await sharePct(supabase, sub.offering_id, amount),
        funded_on: str(f, 'funded_on') || new Date().toISOString().slice(0, 10),
      });
      if (error) back(f, error.message, 'error');
    }
  }
  if (status !== 'funded') {
    // Moving a funded subscription back removes the position it created.
    await supabase.from('investments').delete().eq('subscription_id', id);
  }
  const { error } = await supabase
    .from('subscriptions')
    .update({ status, signed_at: status === 'signed' || status === 'funded' ? sub.signed_at ?? new Date().toISOString() : sub.signed_at })
    .eq('id', id);
  back(f, error ? error.message : status === 'funded' ? 'Marked funded. The investment now shows in their portfolio.' : `Marked ${status}.`, error ? 'error' : 'ok');
}

export async function addInvestment(f: FormData) {
  const { supabase } = await requireAdmin();
  const amount = num(f, 'amount');
  const offeringId = str(f, 'offering_id');
  if (!amount || amount <= 0 || !offeringId) back(f, 'Offering and amount are required.', 'error');
  const { error } = await supabase.from('investments').insert({
    user_id: str(f, 'user_id'),
    offering_id: offeringId,
    amount,
    tier: tierFor(amount)?.name ?? null,
    share_pct: num(f, 'share_pct') ?? (await sharePct(supabase, offeringId, amount)),
    funded_on: str(f, 'funded_on') || new Date().toISOString().slice(0, 10),
    notes: str(f, 'notes') || null,
  });
  back(f, error ? error.message : 'Investment recorded.', error ? 'error' : 'ok');
}

export async function deleteInvestment(f: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from('investments').delete().eq('id', str(f, 'id'));
  back(f, error ? error.message : 'Investment and its distributions removed.', error ? 'error' : 'ok');
}

export async function addDistribution(f: FormData) {
  const { supabase } = await requireAdmin();
  const amount = num(f, 'amount');
  if (!amount || amount <= 0) back(f, 'Enter an amount.', 'error');
  const { error } = await supabase.from('distributions').insert({
    investment_id: str(f, 'investment_id'),
    amount,
    kind: str(f, 'kind') || 'Return of capital',
    paid_on: str(f, 'paid_on') || new Date().toISOString().slice(0, 10),
    memo: str(f, 'memo') || null,
  });
  back(f, error ? error.message : 'Distribution recorded.', error ? 'error' : 'ok');
}

/** Splits one payment across every investor in an offering, pro rata by amount invested. */
export async function distributeProRata(f: FormData) {
  const { supabase } = await requireAdmin();
  const total = num(f, 'total');
  if (!total || total <= 0) back(f, 'Enter the total being distributed.', 'error');
  const { data: inv } = await supabase.from('investments').select('id, amount').eq('offering_id', str(f, 'offering_id'));
  if (!inv?.length) back(f, 'No funded investments in this offering yet.', 'error');

  const base = inv.reduce((s, i) => s + Number(i.amount), 0);
  const totalCents = Math.round(total * 100);
  const rows = inv.map((i) => ({ id: i.id, cents: Math.floor((totalCents * Number(i.amount)) / base) }));
  let left = totalCents - rows.reduce((s, r) => s + r.cents, 0);
  for (let k = 0; left > 0; k = (k + 1) % rows.length, left--) rows[k].cents += 1; // hand out rounding pennies

  const paid_on = str(f, 'paid_on') || new Date().toISOString().slice(0, 10);
  const { error } = await supabase.from('distributions').insert(
    rows
      .filter((r) => r.cents > 0)
      .map((r) => ({ investment_id: r.id, amount: r.cents / 100, kind: str(f, 'kind') || 'Return of capital', paid_on, memo: str(f, 'memo') || null })),
  );
  back(f, error ? error.message : `$${total.toLocaleString()} split across ${rows.length} investors.`, error ? 'error' : 'ok');
}

export async function deleteDistribution(f: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from('distributions').delete().eq('id', str(f, 'id'));
  back(f, error ? error.message : 'Distribution removed.', error ? 'error' : 'ok');
}
