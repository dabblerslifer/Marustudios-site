import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { date, money } from '@/lib/format';
import Pill from '@/components/Pill';

export const metadata = { title: 'Investors' };

export default async function Investors({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  let query = supabase.from('profiles').select('*').order('created_at', { ascending: false });
  if (sp.status) query = query.eq('status', sp.status);
  const [{ data: people }, { data: qs }, { data: inv }] = await Promise.all([
    query,
    supabase.from('questionnaires').select('user_id, accredited, answers'),
    supabase.from('investments').select('user_id, amount'),
  ]);
  const qMap = new Map((qs ?? []).map((q) => [q.user_id, q]));
  const invested = new Map<string, number>();
  for (const i of inv ?? []) invested.set(i.user_id, (invested.get(i.user_id) ?? 0) + Number(i.amount));
  const term = (sp.q ?? '').toLowerCase();
  const list = (people ?? []).filter((p) => !term || `${p.full_name} ${p.email}`.toLowerCase().includes(term));

  return (
    <div>
      <div className="between pagehead">
        <h1>Investors.</h1>
        <form className="row">
          <input name="q" placeholder="Search name or email" defaultValue={sp.q ?? ''} style={{ width: 240 }} />
          <select name="status" defaultValue={sp.status ?? ''} style={{ width: 160 }}>
            <option value="">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="declined">Declined</option>
          </select>
          <button className="btn ghost sm">Filter</button>
        </form>
      </div>
      <div className="card tablewrap">
        <table>
          <thead><tr><th>Investor</th><th>Status</th><th>Profile</th><th>State</th><th className="num">Invested</th><th>Joined</th></tr></thead>
          <tbody>
            {list.map((p) => {
              const q = qMap.get(p.id);
              return (
                <tr key={p.id}>
                  <td><Link href={`/admin/investors/${p.id}`}><b>{p.full_name ?? '(no name)'}</b></Link><div className="grey" style={{ fontSize: 13 }}>{p.email}</div></td>
                  <td>{p.role === 'admin' ? <Pill status="approved" label="Admin" /> : <Pill status={p.status} />}</td>
                  <td>{q ? (q.accredited ? 'Accredited' : 'Non-accredited') : <span className="grey">Not started</span>}</td>
                  <td>{q?.answers?.state ?? '—'}</td>
                  <td className="num">{money(invested.get(p.id) ?? 0)}</td>
                  <td>{date(p.created_at)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {list.length === 0 && <div className="empty">No investors match.</div>}
      </div>
    </div>
  );
}
