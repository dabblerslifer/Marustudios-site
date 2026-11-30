import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { bytes, date, money } from '@/lib/format';
import Flash from '@/components/Flash';
import Pill from '@/components/Pill';
import SubmitButton from '@/components/SubmitButton';
import Uploader from '@/components/admin/Uploader';
import PosterUpload from '@/components/admin/PosterUpload';
import UpdateForm from '@/components/admin/UpdateForm';
import type { DocumentRow, Offering } from '@/lib/types';
import { deleteDocument, deleteOffering, deleteUpdate, distributeProRata, setSubscriptionStatus, updateDocument, updateOffering } from '../../actions';

export const metadata = { title: 'Edit offering' };
const today = () => new Date().toISOString().slice(0, 10);

export default async function EditOffering({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { supabase } = await requireAdmin();
  const { data: o } = await supabase.from('offerings').select('*').eq('id', id).maybeSingle<Offering>();
  if (!o) notFound();
  const [{ data: docs }, { data: updates }, { data: subs }, { data: inv }, { data: views }] = await Promise.all([
    supabase.from('documents').select('*').eq('offering_id', id).order('folder').order('name'),
    supabase.from('updates').select('*').eq('offering_id', id).order('published_at', { ascending: false }),
    supabase.from('subscriptions').select('*, profiles(full_name, email)').eq('offering_id', id).order('created_at', { ascending: false }),
    supabase.from('investments').select('*, profiles(full_name, email), distributions(amount)').eq('offering_id', id).order('amount', { ascending: false }),
    supabase.from('document_views').select('viewed_at, documents!inner(name, offering_id), profiles(full_name, email)').eq('documents.offering_id', id).order('viewed_at', { ascending: false }).limit(30),
  ]);
  const backTo = `/admin/offerings/${id}`;
  const funded = (inv ?? []).reduce((s, i) => s + Number(i.amount), 0);
  const distributed = (inv ?? []).reduce((s, i: any) => s + (i.distributions ?? []).reduce((t: number, d: any) => t + Number(d.amount), 0), 0);

  return (
    <div className="stack-lg">
      <div>
        <p className="mono grey" style={{ marginBottom: 12 }}><Link href="/admin/offerings">← Offerings</Link></p>
        <div className="between">
          <h1>{o.title}</h1>
          <div className="row"><Pill status={o.status} />{o.status !== 'draft' && <Link className="btn ghost sm" href={`/offerings/${o.slug}`}>View as investor ↗</Link>}</div>
        </div>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      <div className="grid4">
        <div className="card stat"><p className="mono">Funded</p><p className="v">{money(funded)}</p><p className="s">{(inv ?? []).length} investors</p></div>
        <div className="card stat"><p className="mono">Of target</p><p className="v">{o.target_raise ? `${Math.round((funded / Number(o.target_raise)) * 100)}%` : '—'}</p><p className="s">{o.target_raise ? money(o.target_raise) : 'No target set'}</p></div>
        <div className="card stat"><p className="mono">Pipeline</p><p className="v">{money((subs ?? []).filter((s) => s.status === 'started' || s.status === 'signed').reduce((t, s) => t + Number(s.amount), 0))}</p><p className="s">started or signed</p></div>
        <div className="card stat"><p className="mono">Distributed</p><p className="v">{money(distributed)}</p><p className="s">{funded ? `${Math.round((distributed / funded) * 100)}% of capital` : '—'}</p></div>
      </div>

      <form action={updateOffering} className="card">
        <input type="hidden" name="id" value={o.id} /><input type="hidden" name="back" value={backTo} />
        <h2 style={{ marginBottom: 14 }}>Details</h2>
        <div className="grid3">
          <div><label>Title</label><input name="title" defaultValue={o.title} required /></div>
          <div><label>Web address</label><input name="slug" defaultValue={o.slug} required /></div>
          <div>
            <label>Status</label>
            <select name="status" defaultValue={o.status}>
              <option value="draft">Draft · admins only</option>
              <option value="coming_soon">Coming soon · review only, no subscriptions</option>
              <option value="open">Open · accepting subscriptions</option>
              <option value="closed">Closed</option>
              <option value="funded">Funded</option>
            </select>
          </div>
        </div>
        <div className="grid3 field">
          <div><label>Type</label><input name="kind" defaultValue={o.kind} /></div>
          <div><label>Director</label><input name="director" defaultValue={o.director ?? ''} /></div>
          <div><label>Production company</label><input name="production_company" defaultValue={o.production_company ?? ''} /></div>
        </div>
        <div className="field"><label>Logline</label><input name="logline" defaultValue={o.logline ?? ''} /></div>
        <div className="field"><label>Description (line breaks are kept)</label><textarea name="description" defaultValue={o.description ?? ''} style={{ minHeight: 180 }} /></div>
        <div className="grid4 field">
          <div><label>Target raise</label><input name="target_raise" defaultValue={o.target_raise ?? ''} /></div>
          <div><label>Budget</label><input name="budget" defaultValue={o.budget ?? ''} /></div>
          <div><label>Minimum</label><input name="min_investment" defaultValue={o.min_investment} /></div>
          <div><label>Sort order</label><input name="sort" defaultValue={o.sort} /></div>
        </div>
        <div className="field">
          <label>DocuSign PowerForm link</label>
          <input name="docusign_url" type="url" defaultValue={o.docusign_url ?? ''} placeholder="https://na3.docusign.net/Member/PowerFormSigning.aspx?PowerFormId=…" />
          <p className="hint">
            Investors are sent here after choosing an amount, with their name and email filled in for the
            “{process.env.DOCUSIGN_SIGNER_ROLE || 'Investor'}” role. Leave blank to send documents by email instead.
          </p>
        </div>
        <div className="grid2 field" style={{ alignItems: 'end' }}>
          <div><label>Poster URL</label><input name="poster_url" defaultValue={o.poster_url ?? ''} /></div>
          <PosterUpload offeringId={o.id} />
        </div>
        <div className="field"><SubmitButton pending="Saving…">Save details</SubmitButton></div>
        {o.status === 'open' && !o.docusign_url && <p className="hint red">This offering is open but has no DocuSign link.</p>}
      </form>

      <section className="card" id="docs">
        <h2 style={{ marginBottom: 14 }}>Data room</h2>
        <Uploader offeringId={o.id} />
        <div className="tablewrap" style={{ marginTop: 18 }}>
          <table>
            <thead><tr><th>Name</th><th>Folder</th><th>Access</th><th>Size</th><th>Added</th><th /></tr></thead>
            <tbody>
              {((docs ?? []) as DocumentRow[]).map((d) => (
                <tr key={d.id}>
                  <td colSpan={3}>
                    <form action={updateDocument} className="row" style={{ gap: 6 }}>
                      <input type="hidden" name="id" value={d.id} /><input type="hidden" name="back" value={`${backTo}#docs`} />
                      <input name="name" defaultValue={d.name} style={{ width: 220, padding: 6 }} />
                      <input name="folder" defaultValue={d.folder} style={{ width: 170, padding: 6 }} />
                      <select name="access" defaultValue={d.access} style={{ width: 150, padding: 6 }}>
                        <option value="approved">All approved</option><option value="investors">Investors only</option>
                      </select>
                      <button className="btn ghost sm">Save</button>
                      <a className="grey" href={`/api/documents/${d.id}`} target="_blank" rel="noopener" style={{ fontSize: 13 }}>Open</a>
                    </form>
                  </td>
                  <td>{bytes(d.size_bytes)}</td><td>{date(d.created_at)}</td>
                  <td>
                    <form action={deleteDocument}><input type="hidden" name="id" value={d.id} /><input type="hidden" name="back" value={`${backTo}#docs`} /><SubmitButton className="linkbtn" confirm={`Delete “${d.name}”?`}>Delete</SubmitButton></form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card" id="subs">
        <h2 style={{ marginBottom: 14 }}>Subscriptions</h2>
        {(subs ?? []).length === 0 ? <p className="grey">None yet.</p> : (
          <div className="tablewrap">
            <table>
              <thead><tr><th>Investor</th><th className="num">Amount</th><th>Tier</th><th>Status</th><th>Started</th><th>Move to</th></tr></thead>
              <tbody>
                {subs!.map((s: any) => (
                  <tr key={s.id}>
                    <td><Link href={`/admin/investors/${s.user_id}`}>{s.profiles?.full_name ?? s.profiles?.email}</Link></td>
                    <td className="num">{money(s.amount)}</td><td>{s.tier}</td><td><Pill status={s.status} /></td><td>{date(s.created_at)}</td>
                    <td>
                      <form action={setSubscriptionStatus} className="row" style={{ gap: 6 }}>
                        <input type="hidden" name="id" value={s.id} /><input type="hidden" name="back" value={`${backTo}#subs`} />
                        {s.status !== 'funded' && s.status !== 'cancelled' && <input type="date" name="funded_on" defaultValue={today()} style={{ width: 150, padding: 6 }} title="Funded on" />}
                        {s.status === 'started' && <button className="btn ghost sm" name="status" value="signed">Signed</button>}
                        {s.status !== 'funded' && s.status !== 'cancelled' && <button className="btn sm" name="status" value="funded">Funded</button>}
                        {s.status !== 'cancelled' && s.status !== 'funded' && <button className="btn ghost sm" name="status" value="cancelled">Cancel</button>}
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card" id="cap">
        <h2 style={{ marginBottom: 14 }}>Investors & distributions</h2>
        {(inv ?? []).length === 0 ? <p className="grey">No funded investments yet.</p> : (
          <>
            <div className="tablewrap">
              <table>
                <thead><tr><th>Investor</th><th>Tier</th><th>Funded</th><th className="num">Invested</th><th className="num">Share of raise</th><th className="num">Distributed</th></tr></thead>
                <tbody>
                  {inv!.map((i: any) => (
                    <tr key={i.id}>
                      <td><Link href={`/admin/investors/${i.user_id}`}>{i.profiles?.full_name ?? i.profiles?.email}</Link></td>
                      <td>{i.tier}</td><td>{date(i.funded_on)}</td><td className="num">{money(i.amount)}</td>
                      <td className="num">{i.share_pct ? `${Number(i.share_pct).toFixed(4)}%` : '—'}</td>
                      <td className="num">{money((i.distributions ?? []).reduce((t: number, d: any) => t + Number(d.amount), 0), { cents: true })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <form action={distributeProRata} className="card" style={{ background: 'var(--black)', marginTop: 18 }}>
              <input type="hidden" name="offering_id" value={o.id} /><input type="hidden" name="back" value={`${backTo}#cap`} />
              <h3>Record a distribution to all investors</h3>
              <p className="grey" style={{ fontSize: 14, margin: '6px 0 14px' }}>
                Enter the total paid out. It’s split by amount invested, to the cent, and appears in each investor’s
                portfolio. This records the payment; send the money through your bank as usual.
              </p>
              <div className="row">
                <input name="total" placeholder="Total, e.g. 125000" required style={{ width: 180 }} />
                <select name="kind" style={{ width: 180 }}><option>Return of capital</option><option>Profit share</option><option>Other</option></select>
                <input type="date" name="paid_on" defaultValue={today()} style={{ width: 160 }} />
                <input name="memo" placeholder="Memo, e.g. Q3 streaming revenue" style={{ width: 240 }} />
                <SubmitButton className="btn sm" pending="Splitting…" confirm="Record this distribution for every investor in this offering?">Record distribution</SubmitButton>
              </div>
            </form>
          </>
        )}
      </section>

      <section className="card" id="updates">
        <h2 style={{ marginBottom: 14 }}>Updates</h2>
        <UpdateForm offeringId={o.id} />
        <div style={{ marginTop: 18 }}>
          {(updates ?? []).map((u: any) => (
            <article className="update" key={u.id}>
              <div className="between">
                <p className="mono when">{date(u.published_at)} · {u.audience === 'investors' ? 'Investors in project' : 'All approved'}{u.file_name ? ` · Attachment: ${u.file_name}` : ''}</p>
                <form action={deleteUpdate}><input type="hidden" name="id" value={u.id} /><input type="hidden" name="back" value={`${backTo}#updates`} /><SubmitButton className="linkbtn" confirm="Delete this update?">Delete</SubmitButton></form>
              </div>
              <h3>{u.title}</h3>
              <div className="prose" style={{ marginTop: 6 }}>{u.body}</div>
            </article>
          ))}
        </div>
      </section>

      <section className="card">
        <h2 style={{ marginBottom: 14 }}>Data room activity</h2>
        {(views ?? []).length === 0 ? <p className="grey">No documents opened yet.</p> : (
          <div className="tablewrap"><table><tbody>
            {views!.map((v: any, n: number) => <tr key={n}><td>{v.profiles?.full_name ?? v.profiles?.email}</td><td>{v.documents?.name}</td><td className="grey">{date(v.viewed_at)}</td></tr>)}
          </tbody></table></div>
        )}
      </section>

      <form action={deleteOffering}>
        <input type="hidden" name="id" value={o.id} /><input type="hidden" name="back" value={backTo} />
        <SubmitButton className="linkbtn" confirm={`Delete ${o.title} and its data room? This can’t be undone.`}>Delete this offering</SubmitButton>
      </form>
    </div>
  );
}
