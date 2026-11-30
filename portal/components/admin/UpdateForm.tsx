'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { postUpdate } from '@/app/(portal)/admin/actions';
import { uploadFile } from './upload';

export default function UpdateForm({ offeringId }: { offeringId: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState('');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    setBusy(true);
    setErr('');
    setDone('');
    try {
      const file = fd.get('file') as File | null;
      let filePath: string | null = null;
      if (file && file.size > 0) filePath = (await uploadFile('dataroom', `updates/${offeringId ?? 'company'}`, file)).path;
      await postUpdate({
        offeringId,
        title: String(fd.get('title') || ''),
        body: String(fd.get('body') || ''),
        audience: fd.get('audience') === 'approved' ? 'approved' : 'investors',
        filePath,
        fileName: filePath ? file!.name : null,
      });
      form.reset();
      setDone('Posted.');
      router.refresh();
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Could not post');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="card" style={{ background: 'var(--black)' }}>
      <h3 style={{ marginBottom: 12 }}>Post an update</h3>
      <div className="grid2">
        <div><label>Title</label><input name="title" required placeholder="Principal photography wraps" /></div>
        <div>
          <label>Audience</label>
          {offeringId ? (
            <select name="audience" defaultValue="investors">
              <option value="investors">Investors in this project</option>
              <option value="approved">All approved investors</option>
            </select>
          ) : (
            <select name="audience" defaultValue="approved"><option value="approved">All approved investors</option></select>
          )}
        </div>
      </div>
      <div className="field"><label>Message</label><textarea name="body" required /></div>
      <div className="field"><label>Attachment (optional)</label><input type="file" name="file" /></div>
      {err && <div className="flash err" style={{ marginTop: 12 }}>{err}</div>}
      {done && <div className="flash ok" style={{ marginTop: 12 }}>{done}</div>}
      <div className="field"><button className="btn" disabled={busy}>{busy ? 'Posting…' : 'Post update'}</button></div>
    </form>
  );
}
