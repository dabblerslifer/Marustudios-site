import Link from 'next/link';
import { requireApproved } from '@/lib/auth';
import DocList from '@/components/DocList';
import type { DocumentRow } from '@/lib/types';

export const metadata = { title: 'Data room' };

export default async function DataRoom() {
  const { supabase } = await requireApproved();
  const { data } = await supabase
    .from('documents')
    .select('*, offerings(title, slug, sort)')
    .order('folder')
    .order('name');
  const docs = (data ?? []) as (DocumentRow & { offerings: { title: string; slug: string; sort: number } | null })[];
  const company = docs.filter((d) => !d.offering_id);
  const byOffering = new Map<string, typeof docs>();
  for (const d of docs.filter((d) => d.offering_id)) {
    const k = d.offering_id!;
    byOffering.set(k, [...(byOffering.get(k) ?? []), d]);
  }

  return (
    <div>
      <div className="pagehead">
        <p className="mono">Data room</p>
        <h1>Documents.</h1>
        <p className="lede">
          Offering documents, budgets, financials and investor reports. Every download is a private, short-lived link
          and is logged.
        </p>
      </div>
      <div className="stack-lg">
        <section className="card">
          <h2 style={{ marginBottom: 16 }}>Maru Studio</h2>
          <DocList docs={company} empty="Company documents will be posted here." />
        </section>
        {[...byOffering.values()]
          .sort((a, b) => (a[0].offerings?.sort ?? 0) - (b[0].offerings?.sort ?? 0))
          .map((list) => (
            <section className="card" key={list[0].offering_id}>
              <div className="between" style={{ marginBottom: 16 }}>
                <h2>{list[0].offerings?.title}</h2>
                <Link className="grey" href={`/offerings/${list[0].offerings?.slug}`}>Offering →</Link>
              </div>
              <DocList docs={list} />
            </section>
          ))}
      </div>
    </div>
  );
}
