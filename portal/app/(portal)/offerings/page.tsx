import Link from 'next/link';
import { requireApproved } from '@/lib/auth';
import { shortMoney, money } from '@/lib/format';
import Pill from '@/components/Pill';
import type { Offering } from '@/lib/types';

export const metadata = { title: 'Offerings' };

const ORDER: Record<string, number> = { open: 0, coming_soon: 1, funded: 2, closed: 3, draft: 4 };

export default async function Offerings() {
  const { supabase } = await requireApproved();
  const { data } = await supabase.from('offerings').select('*').order('sort').order('created_at', { ascending: false });
  const list = ((data ?? []) as Offering[]).sort((a, b) => ORDER[a.status] - ORDER[b.status]);

  return (
    <div>
      <div className="pagehead">
        <p className="mono">Offerings</p>
        <h1>Films and series.</h1>
        <p className="lede">Every project is produced by SOMA Studios and managed by Maru. Minimums start at $500.</p>
      </div>
      {list.length === 0 ? (
        <div className="empty">No offerings yet. We’ll email you when the first one opens.</div>
      ) : (
        <div className="grid3">
          {list.map((o) => (
            <Link key={o.id} href={`/offerings/${o.slug}`} className="offer">
              <div
                className={`poster ${o.poster_url ? '' : 'blank'}`}
                style={o.poster_url ? { backgroundImage: `url("${o.poster_url.replace(/["\\]/g, '')}")` } : undefined}
              >
                <Pill status={o.status} />
              </div>
              <div className="body">
                <p className="mono grey">{o.kind}</p>
                <h3>{o.title}</h3>
                {o.logline && <p className="grey" style={{ fontSize: 14 }}>{o.logline}</p>}
                <p className="mono grey" style={{ marginTop: 'auto', paddingTop: 10 }}>
                  {o.target_raise ? `Raise ${shortMoney(o.target_raise)} · ` : ''}Min {money(o.min_investment)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
