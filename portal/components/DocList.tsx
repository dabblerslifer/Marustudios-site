import { bytes } from '@/lib/format';
import type { DocumentRow } from '@/lib/types';

function ext(name: string, path: string) {
  const m = (name.match(/\.([a-z0-9]{2,4})$/i) || path.match(/\.([a-z0-9]{2,4})$/i));
  return m ? m[1].toUpperCase() : 'FILE';
}

/** Groups documents by folder. Each opens through /api/documents/[id], which checks access and logs the view. */
export default function DocList({ docs, empty = 'No documents yet.' }: { docs: DocumentRow[]; empty?: string }) {
  if (!docs.length) return <div className="empty">{empty}</div>;
  const folders = new Map<string, DocumentRow[]>();
  for (const d of docs) folders.set(d.folder, [...(folders.get(d.folder) ?? []), d]);
  return (
    <div>
      {[...folders.entries()].map(([folder, items]) => (
        <div className="folder" key={folder}>
          <h4>{folder}</h4>
          {items.map((d) => (
            <a key={d.id} className="doc" href={`/api/documents/${d.id}`} target="_blank" rel="noopener">
              <span className="ico">{ext(d.name, d.storage_path)}</span>
              <span>{d.name}</span>
              <span className="meta">
                {d.access === 'investors' ? 'Investors only · ' : ''}
                {bytes(d.size_bytes)}
              </span>
            </a>
          ))}
        </div>
      ))}
    </div>
  );
}
