import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { date, money } from '@/lib/format';
import { ACCREDITATION, ACKS, type Answers } from '@/lib/questionnaire';
import Flash from '@/components/Flash';
import Pill from '@/components/Pill';
import SubmitButton from '@/components/SubmitButton';
import type { Profile } from '@/lib/types';
import { addDistribution, addInvestment, deleteDistribution, deleteInvestment, setInvestorStatus, setRole, setSubscriptionStatus } from '../../actions';

export const metadata = { title: 'Investor' };
const today = () => new Date().toISOString().slice(0, 10);

export default async function InvestorDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { supabase, profile: me } = await requireAdmin();
  const { data: p } = await supabase.from('profiles').select('*').eq('id', id).maybeSingle<Profile>();
  if (!p) notFound();
  const [{ data: q }, { data: subs }, { data: inv }, { data: offerings }, { data: views }] = await Promise.all([
    supabase.from('questionnaires').select('*').eq('user_id', id).maybeSingle(),
    supabase.from('subscriptions').select('*, offerings(title)').eq('user_id', id).order('created_at', { ascending: false }),
    supabase.from('investments').select('*, offerings(title), distributions(*)').eq('user_id', id).order('funded_on', { ascending: false }),
    supabase.from('offerings').select('id, title').order('sort'),
    supabase.from('document_views').select('viewed_at, documents(name)').eq('user_id', id).order('viewed_at', { ascending: false }).limit(15),
  ]);
  const a: Answers = q?.answers ?? {};
  const backTo = `/admin/investors/${id}`;
  const label = (v: string) => ACCREDITATION.find((x) => x.v === v)?.l ?? v;

  return (
    <div className="stack-lg">
      <div>
        <p className="mono grey" style={{ marginBottom: 12 }}><Link href="/admin/investors">← Investors</Link></p>
        <div className="between">
          <div>
            <h1>{p.full_name ?? p.email}</h1>
            <p className="grey" style={{ marginTop: 8 }}>{p.email}{p.phone ? ` · ${p.phone}` : ''} · joined {date(p.created_at)}</p>
          </div>
          {p.role === 'admin' ? <Pill status="approved" label="Admin" /> : <Pill status={p.status} />}
        </div>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      <div className="split">
        <section className="card">
          <h2 style={{ marginBottom: 14 }}>Investor profile</h2>
          {!q ? <div className="empty">They haven’t completed the questionnaire yet.</div> : (
            <dl className="kv">
              <dt>Submitted</dt><dd>{date(q.submitted_at)}{q.updated_at !== q.submitted_at ? ` · edited ${date(q.updated_at)}` : ''}</dd>
              <dt>Investing as</dt><dd>{a.investing_as}{a.entity_name ? ` · ${a.entity_name}` : ''}</dd>
              <dt>Address</dt><dd>{[a.street, a.city, a.state, a.zip].filter(Boolean).join(', ') || '—'}</dd>
              <dt>U.S. person</dt><dd>{a.us_person}</dd>
              <dt>Accreditation</dt><dd><b>{q.accredited ? 'Accredited' : 'Non-accredited'}</b>{(a.accreditation ?? []).map((v) => <div key={v} className="grey" style={{ fontSize: 13 }}>• {label(v)}</div>)}</dd>
              <dt>Income</dt><dd>{a.income}</dd>
              <dt>Net worth (ex. home)</dt><dd>{a.net_worth}</dd>
              <dt>Private investments</dt><dd>{a.experience}</dd>
              <dt>Film/TV before</dt><dd>{a.film_before || '—'}</dd>
              <dt>OK with 3–7 yr hold</dt><dd>{a.horizon}</dd>
              <dt>Typical check</dt><dd>{a.check_size || '—'}</dd>
              <dt>Interests</dt><dd>{(a.genres ?? []).join(', ') || '—'}</dd>
              <dt>Motivation</dt><dd>{a.perks || '—'}</dd>
              <dt>Source</dt><dd>{[a.source, a.referrer && `ref. ${a.referrer}`].filter(Boolean).join(' · ') || '—'}</dd>
              <dt>Acknowledgments</dt><dd>{(a.acks ?? []).length}/{ACKS.length} confirmed</dd>
            </dl>
          )}
          {(views ?? []).length > 0 && (
            <details style={{ marginTop: 20 }}>
              <summary>Documents opened ({views!.length})</summary>
              <ul className="grey" style={{ fontSize: 14 }}>{views!.map((v: any, n: number) => <li key={n}>{v.documents?.name} · {date(v.viewed_at)}</li>)}</ul>
            </details>
          )}
        </section>

        <aside className="card">
          <h2 style={{ marginBottom: 14 }}>Review</h2>
          <form action={setInvestorStatus} className="stack">
            <input type="hidden" name="id" value={p.id} /><input type="hidden" name="back" value={backTo} />
            <div><label>Internal note (never shown to the investor)</label><textarea name="admin_note" defaultValue={p.admin_note ?? ''} style={{ minHeight: 80 }} /></div>
            <div className="row">
              <button className="btn sm" name="status" value="approved">Approve</button>
              <button className="btn ghost sm" name="status" value="pending">Set pending</button>
              <button className="btn ghost sm" name="status" value="declined">Decline</button>
            </div>
            {p.approved_at && <p className="hint">Approved {date(p.approved_at)}</p>}
          </form>
          {p.id !== me.id && (
            <form action={setRole} style={{ marginTop: 22 }}>
              <input type="hidden" name="id" value={p.id} /><input type="hidden" name="back" value={backTo} />
              <input type="hidden" name="role" value={p.role === 'admin' ? 'investor' : 'admin'} />
              <SubmitButton className="linkbtn" confirm={p.role === 'admin' ? 'Remove admin access?' : 'Give this person full admin access, including every investor’s data?'}>
                {p.role === 'admin' ? 'Remove admin access' : 'Make admin'}
              </SubmitButton>
            </form>
          )}
        </aside>
      </div>

      <section className="card">
        <h2 style={{ marginBottom: 14 }}>Subscriptions</h2>
        {(subs ?? []).length === 0 ? <p className="grey">None yet.</p> : (
          <div className="tablewrap">
            <table>
              <thead><tr><th>Offering</th><th className="num">Amount</th><th>Tier</th><th>Status</th><th>Started</th><th>Envelope</th><th>Move to</th></tr></thead>
              <tbody>
                {subs!.map((s: any) => (
                  <tr key={s.id}>
                    <td>{s.offerings?.title}</td><td className="num">{money(s.amount)}</td><td>{s.tier}</td>
                    <td><Pill status={s.status} /></td><td>{date(s.created_at)}</td>
                    <td className="grey" style={{ fontSize: 12 }}>{s.envelope_id ? s.envelope_id.slice(0, 8) + '…' : '—'}</td>
                    <td>
                      <form action={setSubscriptionStatus} className="row" style={{ gap: 6 }}>
                        <input type="hidden" name="id" value={s.id} /><input type="hidden" name="back" value={backTo} />
                        {s.status !== 'funded' && <input type="date" name="funded_on" defaultValue={today()} style={{ width: 150, padding: 6 }} title="Funded on" />}
                        {s.status === 'started' && <button className="btn ghost sm" name="status" value="signed">Signed</button>}
                        {s.status !== 'funded' && s.status !== 'cancelled' && <button className="btn sm" name="status" value="funded">Funded</button>}
                        {s.status !== 'cancelled' && <button className="btn ghost sm" name="status" value="cancelled">Cancel</button>}
                        {s.status === 'cancelled' && <button className="btn ghost sm" name="status" value="started">Reopen</button>}
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <h2 style={{ marginBottom: 14 }}>Investments & distributions</h2>
        {(inv ?? []).map((i: any) => (
          <div key={i.id} className="card" style={{ background: 'var(--black)', marginBottom: 14 }}>
            <div className="between">
              <div>
                <h3>{i.offerings?.title}</h3>
                <p className="grey" style={{ fontSize: 14 }}>{money(i.amount)} · {i.tier ?? '—'} · funded {date(i.funded_on)}{i.share_pct ? ` · ${Number(i.share_pct).toFixed(4)}% of raise` : ''}</p>
              </div>
              <form action={deleteInvestment}>
                <input type="hidden" name="id" value={i.id} /><input type="hidden" name="back" value={backTo} />
                <SubmitButton className="linkbtn" confirm="Delete this investment and its distribution history?">Delete</SubmitButton>
              </form>
            </div>
            {(i.distributions ?? []).length > 0 && (
              <table style={{ marginTop: 10 }}>
                <tbody>
                  {i.distributions.sort((x: any, y: any) => (x.paid_on < y.paid_on ? 1 : -1)).map((d: any) => (
                    <tr key={d.id}>
                      <td>{date(d.paid_on)}</td><td>{d.kind}</td><td className="grey">{d.memo}</td><td className="num">{money(d.amount, { cents: true })}</td>
                      <td style={{ width: 60 }}>
                        <form action={deleteDistribution}><input type="hidden" name="id" value={d.id} /><input type="hidden" name="back" value={backTo} /><SubmitButton className="linkbtn" confirm="Remove this distribution?">Remove</SubmitButton></form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <form action={addDistribution} className="row" style={{ marginTop: 12 }}>
              <input type="hidden" name="investment_id" value={i.id} /><input type="hidden" name="back" value={backTo} />
              <input name="amount" placeholder="Amount" style={{ width: 120 }} required />
              <select name="kind" style={{ width: 180 }}><option>Return of capital</option><option>Profit share</option><option>Other</option></select>
              <input type="date" name="paid_on" defaultValue={today()} style={{ width: 160 }} />
              <input name="memo" placeholder="Memo (optional)" style={{ width: 200 }} />
              <SubmitButton className="btn ghost sm" pending="Saving…">Add distribution</SubmitButton>
            </form>
          </div>
        ))}
        <details>
          <summary>Record an investment manually (e.g., funded outside the portal)</summary>
          <form action={addInvestment} className="row" style={{ marginTop: 12 }}>
            <input type="hidden" name="user_id" value={p.id} /><input type="hidden" name="back" value={backTo} />
            <select name="offering_id" required style={{ width: 220 }} defaultValue="">
              <option value="" disabled>Offering…</option>
              {(offerings ?? []).map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}
            </select>
            <input name="amount" placeholder="Amount" required style={{ width: 120 }} />
            <input type="date" name="funded_on" defaultValue={today()} style={{ width: 160 }} />
            <input name="share_pct" placeholder="Share % (auto)" style={{ width: 130 }} />
            <input name="notes" placeholder="Notes" style={{ width: 180 }} />
            <SubmitButton className="btn sm" pending="Saving…">Record</SubmitButton>
          </form>
        </details>
      </section>
    </div>
  );
}
