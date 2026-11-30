import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireApproved } from '@/lib/auth';
import { createServiceClient } from '@/lib/supabase/server';
import { date, money, shortMoney } from '@/lib/format';
import Flash from '@/components/Flash';
import Pill from '@/components/Pill';
import DocList from '@/components/DocList';
import type { DocumentRow, Offering } from '@/lib/types';
import InvestBox from './InvestBox';
import { subscribe } from './actions';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return { title: slug.replace(/-/g, ' ') };
}

export default async function OfferingPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const { supabase, profile } = await requireApproved();
  const { data: o } = await supabase.from('offerings').select('*').eq('slug', slug).maybeSingle<Offering>();
  if (!o) notFound();

  const [{ data: docs }, { data: updates }, { data: mine }, { data: myInv }, { data: q }] = await Promise.all([
    supabase.from('documents').select('*').eq('offering_id', o.id).order('folder').order('name'),
    supabase.from('updates').select('*').eq('offering_id', o.id).order('published_at', { ascending: false }),
    supabase.from('subscriptions').select('*').eq('offering_id', o.id).eq('user_id', profile.id).neq('status', 'cancelled').order('created_at', { ascending: false }),
    supabase.from('investments').select('amount, tier, funded_on').eq('offering_id', o.id).eq('user_id', profile.id),
    supabase.from('questionnaires').select('accredited').eq('user_id', profile.id).maybeSingle(),
  ]);

  // Raise progress is an aggregate across all investors, so it's read with the service key.
  let raised = 0;
  if (o.target_raise) {
    const svc = createServiceClient();
    const [{ data: inv }, { data: signed }] = await Promise.all([
      svc.from('investments').select('amount, subscription_id').eq('offering_id', o.id),
      svc.from('subscriptions').select('id, amount').eq('offering_id', o.id).eq('status', 'signed'),
    ]);
    raised = (inv ?? []).reduce((s, r) => s + Number(r.amount), 0) + (signed ?? []).reduce((s, r) => s + Number(r.amount), 0);
  }
  const pct = o.target_raise ? Math.min(100, (raised / Number(o.target_raise)) * 100) : 0;
  const pendingSig = (mine ?? []).find((s: any) => s.status === 'started');

  return (
    <div>
      <p className="mono grey" style={{ marginBottom: 14 }}><Link href="/offerings">← Offerings</Link></p>
      <Flash ok={sp.ok} error={sp.error} />
      <div className="split">
        <div className="stack-lg">
          <div className="row" style={{ alignItems: 'flex-start', gap: 26 }}>
            {o.poster_url && (
              <img src={o.poster_url} alt="" style={{ width: 170, borderRadius: 2, border: '1px solid var(--rule)' }} />
            )}
            <div style={{ flex: 1, minWidth: 240 }}>
              <div className="row"><Pill status={o.status} /><span className="mono grey">{o.kind}</span></div>
              <h1 style={{ marginTop: 12 }}>{o.title}</h1>
              {o.logline && <p className="grey" style={{ fontSize: 18, marginTop: 12 }}>{o.logline}</p>}
              <p className="mono grey" style={{ marginTop: 14 }}>
                {[o.director && `Dir. ${o.director}`, o.production_company && `Produced by ${o.production_company}`].filter(Boolean).join(' · ')}
              </p>
            </div>
          </div>

          <div className="terms">
            <div><p className="mono">Target raise</p><b>{o.target_raise ? shortMoney(o.target_raise) : 'TBA'}</b></div>
            <div><p className="mono">Budget</p><b>{o.budget ? shortMoney(o.budget) : 'TBA'}</b></div>
            <div><p className="mono">Minimum</p><b>{money(o.min_investment)}</b></div>
            <div><p className="mono">Structure</p><b>Revenue share</b></div>
          </div>
          {o.target_raise && o.status !== 'coming_soon' && (
            <div>
              <div className="between" style={{ marginBottom: 8 }}>
                <span className="mono grey">{shortMoney(raised)} committed</span>
                <span className="mono grey">{Math.round(pct)}%</span>
              </div>
              <div className="bar"><i style={{ width: `${pct}%` }} /></div>
            </div>
          )}

          {o.description && (
            <section>
              <h2 style={{ marginBottom: 12 }}>The project</h2>
              <div className="prose">{o.description}</div>
            </section>
          )}

          <section id="data-room">
            <h2 style={{ marginBottom: 14 }}>Data room</h2>
            <DocList docs={(docs ?? []) as DocumentRow[]} empty="Offering documents will be posted here." />
            <p className="lock" style={{ marginTop: 10 }}>
              Some files, like investor reports and tax documents, appear only once you hold a position.
            </p>
          </section>

          <section>
            <h2 style={{ marginBottom: 14 }}>Updates</h2>
            {(updates ?? []).length === 0 ? (
              <div className="empty">No updates yet.</div>
            ) : (
              updates!.map((u: any) => (
                <article className="update" key={u.id} id={u.id}>
                  <p className="mono when">{date(u.published_at)}</p>
                  <h3>{u.title}</h3>
                  <div className="prose" style={{ marginTop: 8 }}>{u.body}</div>
                  {u.file_path && <p style={{ marginTop: 10 }}><a href={`/api/updates/${u.id}/file`} target="_blank" rel="noopener">{u.file_name ?? 'Attachment'} ↗</a></p>}
                </article>
              ))
            )}
          </section>
        </div>

        <aside className="card" id="invest" style={{ position: 'sticky', top: 88 }}>
          {(myInv ?? []).length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <p className="mono grey">Your position</p>
              {myInv!.map((i: any, n: number) => (
                <p key={n} style={{ marginTop: 6 }}><b>{money(i.amount)}</b> · {i.tier ?? '—'} · funded {date(i.funded_on)}</p>
              ))}
            </div>
          )}
          {o.status === 'open' ? (
            <>
              <h2 style={{ marginBottom: 14 }}>Invest</h2>
              {pendingSig && (
                <div className="flash info" style={{ fontSize: 14 }}>
                  You started a {money(pendingSig.amount)} subscription on {date(pendingSig.created_at)}.
                  {o.docusign_url ? ' If you didn’t finish signing, start again below and we’ll replace it.' : ' Documents are on their way.'}
                </div>
              )}
              <InvestBox
                action={subscribe}
                offeringId={o.id}
                min={Number(o.min_investment)}
                hasDocusign={!!o.docusign_url}
                accredited={!!q?.accredited}
              />
            </>
          ) : o.status === 'coming_soon' ? (
            <>
              <h2>Coming soon</h2>
              <p className="grey" style={{ marginTop: 8 }}>
                You can review the project and data room now. Subscriptions open once the offering is live. We’ll email
                you the day it opens.
              </p>
            </>
          ) : (
            <>
              <h2>{o.status === 'funded' ? 'Fully funded' : 'Closed'}</h2>
              <p className="grey" style={{ marginTop: 8 }}>This offering is no longer accepting new investors.</p>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
