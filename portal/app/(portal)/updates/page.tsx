import Link from 'next/link';
import { requireApproved } from '@/lib/auth';
import { date } from '@/lib/format';

export const metadata = { title: 'Updates' };

export default async function Updates() {
  const { supabase } = await requireApproved();
  const { data } = await supabase
    .from('updates')
    .select('*, offerings(title, slug)')
    .order('published_at', { ascending: false })
    .limit(100);
  return (
    <div style={{ maxWidth: 780 }}>
      <div className="pagehead">
        <p className="mono">Updates</p>
        <h1>From the set and the office.</h1>
        <p className="lede">Production milestones, investor reports and company news for the projects you follow and hold.</p>
      </div>
      {(data ?? []).length === 0 ? (
        <div className="empty">No updates yet.</div>
      ) : (
        <div className="card">
          {data!.map((u: any) => (
            <article className="update" key={u.id} id={u.id}>
              <p className="mono when">
                {date(u.published_at)} ·{' '}
                {u.offerings ? <Link href={`/offerings/${u.offerings.slug}`}>{u.offerings.title}</Link> : 'Maru Studio'}
              </p>
              <h3>{u.title}</h3>
              <div className="prose" style={{ marginTop: 8 }}>{u.body}</div>
              {u.file_path && (
                <p style={{ marginTop: 10 }}>
                  <a href={`/api/updates/${u.id}/file`} target="_blank" rel="noopener">{u.file_name ?? 'Attachment'} ↗</a>
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
