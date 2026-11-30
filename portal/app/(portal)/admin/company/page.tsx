import { requireAdmin } from '@/lib/auth';
import { bytes, date } from '@/lib/format';
import Flash from '@/components/Flash';
import SubmitButton from '@/components/SubmitButton';
import Uploader from '@/components/admin/Uploader';
import UpdateForm from '@/components/admin/UpdateForm';
import { deleteDocument, deleteUpdate } from '../actions';

export const metadata = { title: 'Company documents' };

export default async function Company({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { supabase } = await requireAdmin();
  const [{ data: docs }, { data: updates }] = await Promise.all([
    supabase.from('documents').select('*').is('offering_id', null).order('folder').order('name'),
    supabase.from('updates').select('*').is('offering_id', null).order('published_at', { ascending: false }),
  ]);
  return (
    <div className="stack-lg">
      <div className="pagehead" style={{ marginBottom: 0 }}>
        <h1>Company documents & updates.</h1>
        <p className="lede">Visible to every approved investor: Maru’s overview, team bios, advisory board, FAQs and company news.</p>
      </div>
      <Flash ok={sp.ok} error={sp.error} />
      <section className="card">
        <Uploader offeringId={null} />
        <div className="tablewrap" style={{ marginTop: 18 }}>
          <table>
            <tbody>
              {(docs ?? []).map((d) => (
                <tr key={d.id}>
                  <td><a href={`/api/documents/${d.id}`} target="_blank" rel="noopener">{d.name}</a></td><td>{d.folder}</td><td>{bytes(d.size_bytes)}</td><td>{date(d.created_at)}</td>
                  <td><form action={deleteDocument}><input type="hidden" name="id" value={d.id} /><input type="hidden" name="back" value="/admin/company" /><SubmitButton className="linkbtn" confirm={`Delete “${d.name}”?`}>Delete</SubmitButton></form></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="card">
        <UpdateForm offeringId={null} />
        <div style={{ marginTop: 18 }}>
          {(updates ?? []).map((u) => (
            <article className="update" key={u.id}>
              <div className="between">
                <p className="mono when">{date(u.published_at)}{u.file_name ? ` · ${u.file_name}` : ''}</p>
                <form action={deleteUpdate}><input type="hidden" name="id" value={u.id} /><input type="hidden" name="back" value="/admin/company" /><SubmitButton className="linkbtn" confirm="Delete this update?">Delete</SubmitButton></form>
              </div>
              <h3>{u.title}</h3>
              <div className="prose" style={{ marginTop: 6 }}>{u.body}</div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
