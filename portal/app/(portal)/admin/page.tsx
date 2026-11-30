import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { date, money, shortMoney } from '@/lib/format';
import Pill from '@/components/Pill';

export const metadata = { title: 'Admin' };

export default async function AdminHome() {
  const { supabase } = await requireAdmin();
  const [{ data: profiles }, { data: qs }, { data: offerings }, { data: subs }, { data: inv }, { data: dist }, { data: views }] = await Promise.all([
    supabase.from('profiles').select('id, full_name, email, status, role, created_at').order('created_at', { ascending: false }),
    supabase.from('questionnaires').select('user_id, accredited, submitted_at'),
    supabase.from('offerings').select('id, title, status, target_raise').order('sort'),
    supabase.from('subscriptions').select('id, amount, status, created_at, offering_id, user_id, profiles(full_name, email), offerings(title)').in('status', ['started', 'signed']).order('created_at', { ascending: false }),
    supabase.from('investments').select('offering_id, amount, user_id'),
    supabase.from('distributions').select('amount'),
    supabase.from('document_views').select('viewed_at, documents(name), profiles(full_name, email)').order('viewed_at', { ascending: false }).limit(12),
  ]);
  const qMap = new Map((qs ?? []).map((q) => [q.user_id, q]));
  const investors = (profiles ?? []).filter((p) => p.role !== 'admin');
  const toReview = investors.filter((p) => p.status === 'pending' && qMap.has(p.id));
  const raisedBy = new Map<string, number>();
  for (const i of inv ?? []) raisedBy.set(i.offering_id, (raisedBy.get(i.offering_id) ?? 0) + Number(i.amount));
  const signedBy = new Map<string, number>();
  for (const s of subs ?? []) if (s.status === 'signed') signedBy.set(s.offering_id, (signedBy.get(s.offering_id) ?? 0) + Number(s.amount));
  const totalRaised = (inv ?? []).reduce((s, i) => s + Number(i.amount), 0);

  return (
    <div className="stack-lg">
      <div className="pagehead" style={{ marginBottom: 0 }}><h1>Overview.</h1></div>
      <div className="grid4">
        <div className="card stat"><p className="mono">Investors</p><p className="v">{investors.length}</p><p className="s">{investors.filter((p) => p.status === 'approved').length} approved</p></div>
        <div className="card stat"><p className="mono">To review</p><p className="v">{toReview.length}</p><p className="s">{investors.filter((p) => p.status === 'pending' && !qMap.has(p.id)).length} haven’t finished profile</p></div>
        <div className="card stat"><p className="mono">Funded</p><p className="v">{shortMoney(totalRaised)}</p><p className="s">{new Set((inv ?? []).map((i) => i.user_id)).size} investors</p></div>
        <div className="card stat"><p className="mono">Distributed</p><p className="v">{shortMoney((dist ?? []).reduce((s, d) => s + Number(d.amount), 0))}</p><p className="s">all time</p></div>
      </div>

      {toReview.length > 0 && (
        <section className="card bone">
          <h2>Ready for review</h2>
          <div className="tablewrap" style={{ marginTop: 12 }}>
            <table>
              <tbody>
                {toReview.map((p) => (
                  <tr key={p.id}>
                    <td><Link href={`/admin/investors/${p.id}`}><b>{p.full_name ?? p.email}</b></Link><div className="grey" style={{ fontSize: 13 }}>{p.email}</div></td>
                    <td>{qMap.get(p.id)?.accredited ? 'Accredited' : 'Non-accredited'}</td>
                    <td>Submitted {date(qMap.get(p.id)?.submitted_at)}</td>
                    <td><Link className="btn sm" href={`/admin/investors/${p.id}`}>Review</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="card">
        <div className="between"><h2>Offerings</h2><Link className="grey" href="/admin/offerings">Manage →</Link></div>
        <div className="tablewrap" style={{ marginTop: 12 }}>
          <table>
            <thead><tr><th>Offering</th><th>Status</th><th className="num">Target</th><th className="num">Funded</th><th className="num">Signed, unfunded</th><th className="num">% of target</th></tr></thead>
            <tbody>
              {(offerings ?? []).map((o) => {
                const r = raisedBy.get(o.id) ?? 0;
                return (
                  <tr key={o.id}>
                    <td><Link href={`/admin/offerings/${o.id}`}>{o.title}</Link></td>
                    <td><Pill status={o.status} /></td>
                    <td className="num">{o.target_raise ? money(o.target_raise) : '—'}</td>
                    <td className="num">{money(r)}</td>
                    <td className="num">{money(signedBy.get(o.id) ?? 0)}</td>
                    <td className="num">{o.target_raise ? `${Math.round((r / Number(o.target_raise)) * 100)}%` : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid2">
        <section className="card">
          <h2>Open subscriptions</h2>
          {(subs ?? []).length === 0 ? <p className="grey" style={{ marginTop: 10 }}>None right now.</p> : (
            <div className="tablewrap" style={{ marginTop: 12 }}>
              <table>
                <tbody>
                  {subs!.map((s: any) => (
                    <tr key={s.id}>
                      <td><Link href={`/admin/investors/${s.user_id}`}>{s.profiles?.full_name ?? s.profiles?.email}</Link><div className="grey" style={{ fontSize: 13 }}>{s.offerings?.title}</div></td>
                      <td className="num">{money(s.amount)}</td>
                      <td><Pill status={s.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className="card">
          <h2>Recent data room activity</h2>
          {(views ?? []).length === 0 ? <p className="grey" style={{ marginTop: 10 }}>No documents opened yet.</p> : (
            <div className="tablewrap" style={{ marginTop: 12 }}>
              <table>
                <tbody>
                  {views!.map((v: any, n: number) => (
                    <tr key={n}><td>{v.profiles?.full_name ?? v.profiles?.email}</td><td>{v.documents?.name}</td><td className="grey">{date(v.viewed_at)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
