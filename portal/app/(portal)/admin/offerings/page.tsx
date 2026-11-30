import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { money } from '@/lib/format';
import Flash from '@/components/Flash';
import Pill from '@/components/Pill';
import SubmitButton from '@/components/SubmitButton';
import { createOffering } from '../actions';

export const metadata = { title: 'Manage offerings' };

export default async function AdminOfferings({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from('offerings').select('*').order('sort').order('created_at', { ascending: false });
  return (
    <div className="stack-lg">
      <div className="pagehead" style={{ marginBottom: 0 }}><h1>Offerings.</h1></div>
      <Flash ok={sp.ok} error={sp.error} />
      <div className="card tablewrap">
        <table>
          <thead><tr><th>Title</th><th>Type</th><th>Status</th><th className="num">Target</th><th className="num">Min</th><th>DocuSign</th></tr></thead>
          <tbody>
            {(data ?? []).map((o) => (
              <tr key={o.id}>
                <td><Link href={`/admin/offerings/${o.id}`}><b>{o.title}</b></Link><div className="grey" style={{ fontSize: 13 }}>/offerings/{o.slug}</div></td>
                <td>{o.kind}</td><td><Pill status={o.status} /></td>
                <td className="num">{o.target_raise ? money(o.target_raise) : '—'}</td>
                <td className="num">{money(o.min_investment)}</td>
                <td>{o.docusign_url ? 'Linked' : <span className="grey">Not set</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {(data ?? []).length === 0 && <div className="empty">No offerings yet. Create the first one below.</div>}
      </div>
      <form action={createOffering} className="card">
        <input type="hidden" name="back" value="/admin/offerings" />
        <h2 style={{ marginBottom: 14 }}>New offering</h2>
        <div className="grid3">
          <div><label>Title</label><input name="title" required placeholder="The Projectionist" /></div>
          <div><label>Web address (optional)</label><input name="slug" placeholder="the-projectionist" /></div>
          <div>
            <label>Type</label>
            <select name="kind" defaultValue="Feature film"><option>Feature film</option><option>Series</option><option>Documentary</option><option>Short film</option><option>Slate</option></select>
          </div>
        </div>
        <div className="field"><SubmitButton pending="Creating…">Create draft</SubmitButton></div>
      </form>
    </div>
  );
}
