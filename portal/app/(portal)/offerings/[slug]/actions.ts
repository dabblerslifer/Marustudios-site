'use server';
import { redirect } from 'next/navigation';
import { requireApproved } from '@/lib/auth';
import { tierFor } from '@/lib/tiers';
import { createServiceClient } from '@/lib/supabase/server';

/** Records the subscription, then hands the investor to the offering's DocuSign PowerForm. */
export async function subscribe(form: FormData) {
  const { supabase, profile } = await requireApproved();
  const offeringId = String(form.get('offering_id') ?? '');
  const amount = Math.round(Number(form.get('amount')) * 100) / 100;

  const { data: o } = await supabase
    .from('offerings')
    .select('slug, status, min_investment, docusign_url')
    .eq('id', offeringId)
    .single();
  if (!o) redirect('/offerings');
  const back = `/offerings/${o.slug}`;
  if (o.status !== 'open') redirect(`${back}?error=${encodeURIComponent('This offering isn’t accepting subscriptions.')}`);
  if (!Number.isFinite(amount) || amount < Number(o.min_investment)) {
    redirect(`${back}?error=${encodeURIComponent(`The minimum is $${Number(o.min_investment).toLocaleString()}.`)}#invest`);
  }

  const { data: created, error } = await supabase
    .from('subscriptions')
    .insert({ user_id: profile.id, offering_id: offeringId, amount, tier: tierFor(amount)?.name ?? null })
    .select('id')
    .single();
  if (error || !created) redirect(`${back}?error=${encodeURIComponent('We couldn’t start your subscription. Please try again.')}#invest`);

  // An unsigned earlier attempt on the same offering is replaced by this one.
  await createServiceClient()
    .from('subscriptions')
    .update({ status: 'cancelled' })
    .eq('user_id', profile.id)
    .eq('offering_id', offeringId)
    .eq('status', 'started')
    .neq('id', created.id);

  if (o.docusign_url) {
    // PowerForm links accept the signer's name and email for the role on the template.
    const role = process.env.DOCUSIGN_SIGNER_ROLE || 'Investor';
    const url = new URL(o.docusign_url);
    url.searchParams.set(`${role}_Email`, profile.email);
    if (profile.full_name) url.searchParams.set(`${role}_UserName`, profile.full_name);
    redirect(url.toString());
  }
  redirect(`${back}?ok=${encodeURIComponent('Got it. We’ll email your subscription documents within one business day.')}`);
}
