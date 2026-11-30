import Link from 'next/link';
import { requireUser, isApproved } from '@/lib/auth';
import { date, money } from '@/lib/format';
import Flash from '@/components/Flash';
import Pill from '@/components/Pill';

export const metadata = { title: 'Portfolio' };

export default async function Dashboard({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { supabase, profile } = await requireUser();
  const first = (profile.full_name ?? '').split(' ')[0];

  const [{ data: q }, { data: investments }, { data: subs }, { data: updates }] = await Promise.all([
    supabase.from('questionnaires').select('submitted_at').eq('user_id', profile.id).maybeSingle(),
    supabase
      .from('investments')
      .select('*, offerings(title, slug, kind, status), distributions(id, amount, kind, paid_on, memo)')
      .eq('user_id', profile.id)
      .order('funded_on', { ascending: false }),
    supabase
      .from('subscriptions')
      .select('*, offerings(title, slug, docusign_url)')
      .eq('user_id', profile.id)
      .in('status', ['started', 'signed'])
      .order('created_at', { ascending: false }),
    isApproved(profile)
      ? supabase.from('updates').select('id, title, published_at, offering_id, offerings(title, slug)').order('published_at', { ascending: false }).limit(5)
      : Promise.resolve({ data: [] as any[] }),
  ]);

  const inv = investments ?? [];
  const invested = inv.reduce((s: number, i: any) => s + Number(i.amount), 0);
  const allDist = inv.flatMap((i: any) => (i.distributions ?? []).map((d: any) => ({ ...d, project: i.offerings?.title })));
  allDist.sort((a: any, b: any) => (a.paid_on < b.paid_on ? 1 : -1));
  const distributed = allDist.reduce((s: number, d: any) => s + Number(d.amount), 0);

  return (
    <div className="stack-lg">
      <div className="pagehead">
        <p className="mono">Portfolio</p>
        <h1>{first ? `Welcome back, ${first}.` : 'Welcome back.'}</h1>
      </div>

      <Flash ok={sp.ok} error={sp.error} />

      {profile.role !== 'admin' && profile.status === 'pending' && !q && (
        <div className="card bone between">
          <div>
            <h2>Finish your investor profile</h2>
            <p className="grey" style={{ marginTop: 6 }}>
              A few questions about you and your experience. We review every investor before opening the offerings and
              data room.
            </p>
          </div>
          <Link className="btn" href="/questionnaire">Start · 5 minutes</Link>
        </div>
      )}
      {profile.role !== 'admin' && profile.status === 'pending' && q && (
        <div className="card">
          <h3>Your profile is under review</h3>
          <p className="grey">
            Submitted {date(q.submitted_at)}. We usually review within two business days and will email you when
            offerings are unlocked. <Link href="/questionnaire">Edit your answers</Link>
          </p>
        </div>
      )}
      {profile.status === 'declined' && profile.role !== 'admin' && (
        <div className="card">
          <h3>We can’t open offerings to this account right now</h3>
          <p className="grey">If you think this is a mistake, reply to our email or write to bbridges@marustudios.com.</p>
        </div>
      )}

      <div className="grid4">
        <div className="card stat">
          <p className="mono">Invested</p>
          <p className="v">{money(invested)}</p>
          <p className="s">{inv.length} {inv.length === 1 ? 'project' : 'projects'}</p>
        </div>
        <div className="card stat">
          <p className="mono">Distributions</p>
          <p className="v">{money(distributed)}</p>
          <p className="s">{allDist.length} payments</p>
        </div>
        <div className="card stat">
          <p className="mono">Capital returned</p>
          <p className="v">{invested ? `${Math.round((distributed / invested) * 100)}%` : '—'}</p>
          <p className="s">Distributions ÷ invested</p>
        </div>
        <div className="card stat">
          <p className="mono">In progress</p>
          <p className="v">{money((subs ?? []).reduce((s: number, x: any) => s + Number(x.amount), 0))}</p>
          <p className="s">{(subs ?? []).length} pending subscriptions</p>
        </div>
      </div>

      {(subs ?? []).length > 0 && (
        <section className="card">
          <h2>Subscriptions in progress</h2>
          <div className="tablewrap" style={{ marginTop: 14 }}>
            <table>
              <thead>
                <tr><th>Project</th><th className="num">Amount</th><th>Tier</th><th>Status</th><th>Started</th><th /></tr>
              </thead>
              <tbody>
                {subs!.map((s: any) => (
                  <tr key={s.id}>
                    <td><Link href={`/offerings/${s.offerings?.slug}`}>{s.offerings?.title}</Link></td>
                    <td className="num">{money(s.amount)}</td>
                    <td>{s.tier ?? '—'}</td>
                    <td><Pill status={s.status} /></td>
                    <td>{date(s.created_at)}</td>
                    <td>
                      {s.status === 'started' && s.offerings?.docusign_url && (
                        <Link className="btn sm" href={`/offerings/${s.offerings.slug}#invest`}>Finish signing</Link>
                      )}
                      {s.status === 'signed' && <span className="grey" style={{ fontSize: 13 }}>Funding instructions sent by email</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="card">
        <div className="between">
          <h2>Your projects</h2>
          {isApproved(profile) && <Link href="/offerings" className="grey">Browse offerings →</Link>}
        </div>
        {inv.length === 0 ? (
          <div className="empty" style={{ marginTop: 16 }}>No funded investments yet.</div>
        ) : (
          <div className="tablewrap" style={{ marginTop: 14 }}>
            <table>
              <thead>
                <tr><th>Project</th><th>Tier</th><th>Funded</th><th className="num">Invested</th><th className="num">Share of raise</th><th className="num">Distributions</th><th className="num">Returned</th></tr>
              </thead>
              <tbody>
                {inv.map((i: any) => {
                  const d = (i.distributions ?? []).reduce((s: number, x: any) => s + Number(x.amount), 0);
                  return (
                    <tr key={i.id}>
                      <td>
                        <Link href={`/offerings/${i.offerings?.slug}`}><b>{i.offerings?.title}</b></Link>
                        <div className="grey" style={{ fontSize: 13 }}>{i.offerings?.kind}</div>
                      </td>
                      <td>{i.tier ?? '—'}</td>
                      <td>{date(i.funded_on)}</td>
                      <td className="num">{money(i.amount)}</td>
                      <td className="num">{i.share_pct ? `${Number(i.share_pct).toFixed(3)}%` : '—'}</td>
                      <td className="num">{money(d)}</td>
                      <td className="num">{Math.round((d / Number(i.amount)) * 100)}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid2">
        <section className="card">
          <h2>Distribution history</h2>
          {allDist.length === 0 ? (
            <p className="grey" style={{ marginTop: 10 }}>
              Distributions start once a project earns revenue. Investors are paid back first, then share in profits.
            </p>
          ) : (
            <div className="tablewrap" style={{ marginTop: 14 }}>
              <table>
                <thead><tr><th>Date</th><th>Project</th><th>Type</th><th className="num">Amount</th></tr></thead>
                <tbody>
                  {allDist.slice(0, 12).map((d: any) => (
                    <tr key={d.id}>
                      <td>{date(d.paid_on)}</td><td>{d.project}</td><td>{d.kind}</td><td className="num">{money(d.amount, { cents: true })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className="card">
          <div className="between">
            <h2>Latest updates</h2>
            {isApproved(profile) && <Link href="/updates" className="grey">All →</Link>}
          </div>
          {(updates ?? []).length === 0 ? (
            <p className="grey" style={{ marginTop: 10 }}>Production updates for your projects will show up here.</p>
          ) : (
            <div className="stack" style={{ marginTop: 14 }}>
              {updates!.map((u: any) => (
                <Link key={u.id} href={`/updates#${u.id}`} style={{ textDecoration: 'none', display: 'block' }}>
                  <p className="mono grey">{date(u.published_at)} · {u.offerings?.title ?? 'Maru Studio'}</p>
                  <p style={{ fontWeight: 600 }}>{u.title}</p>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
