'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { registerDocument } from '@/app/(portal)/admin/actions';
import { uploadFile } from './upload';

const FOLDERS = ['Offering documents', 'Financials', 'Budget & schedule', 'Creative', 'Team', 'Legal', 'Investor reports', 'Tax documents', 'General'];

export default function Uploader({ offeringId }: { offeringId: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const files = (fd.getAll('files') as File[]).filter((f) => f.size > 0);
    if (!files.length) return setErr('Choose at least one file.');
    setErr('');
    try {
      for (const [i, file] of files.entries()) {
        setBusy(`Uploading ${i + 1} of ${files.length}: ${file.name}`);
        const { path } = await uploadFile('dataroom', offeringId ?? 'company', file);
        await registerDocument({
          offeringId,
          folder: String(fd.get('folder') || 'General'),
          access: fd.get('access') === 'investors' ? 'investors' : 'approved',
          name: files.length === 1 && String(fd.get('name') || '').trim() ? String(fd.get('name')) : file.name.replace(/\.[^.]+$/, ''),
          path,
          size: file.size,
          mime: file.type,
        });
      }
      form.reset();
      router.refresh();
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Upload failed');
    } finally {
      setBusy('');
    }
  }

  return (
    <form onSubmit={onSubmit} className="card" style={{ background: 'var(--black)' }}>
      <h3 style={{ marginBottom: 12 }}>Upload to the data room</h3>
      <div className="grid3">
        <div>
          <label>Folder</label>
          <input name="folder" list="folders" defaultValue="Offering documents" />
          <datalist id="folders">{FOLDERS.map((f) => <option key={f} value={f} />)}</datalist>
        </div>
        <div>
          <label>Who can see it</label>
          <select name="access" defaultValue="approved">
            <option value="approved">All approved investors</option>
            <option value="investors">Only investors in this project</option>
          </select>
        </div>
        <div>
          <label>Display name (single file)</label>
          <input name="name" placeholder="Uses the file name" />
        </div>
      </div>
      <div className="field">
        <input type="file" name="files" multiple />
        <p className="hint">PDFs, spreadsheets, decks or video. Up to 50 MB each on Supabase’s free plan.</p>
      </div>
      {err && <div className="flash err" style={{ marginTop: 12 }}>{err}</div>}
      <div className="field">
        <button className="btn" disabled={!!busy}>{busy || 'Upload'}</button>
      </div>
    </form>
  );
}
