'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { setPoster } from '@/app/(portal)/admin/actions';
import { uploadFile } from './upload';

export default function PosterUpload({ offeringId }: { offeringId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  return (
    <div>
      <label>Upload a poster image (2:3)</label>
      <input
        type="file"
        accept="image/*"
        disabled={busy}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setBusy(true);
          setErr('');
          try {
            const { publicUrl } = await uploadFile('media', `posters/${offeringId}`, file);
            if (publicUrl) await setPoster({ offeringId, url: publicUrl });
            router.refresh();
          } catch (x) {
            setErr(x instanceof Error ? x.message : 'Upload failed');
          } finally {
            setBusy(false);
            e.target.value = '';
          }
        }}
      />
      {busy && <p className="hint">Uploading…</p>}
      {err && <p className="hint red">{err}</p>}
    </div>
  );
}
