'use client';
import { useState } from 'react';
import { TIERS, tierFor } from '@/lib/tiers';
import SubmitButton from '@/components/SubmitButton';

export default function InvestBox({
  action,
  offeringId,
  min,
  hasDocusign,
  accredited,
}: {
  action: (f: FormData) => Promise<void>;
  offeringId: string;
  min: number;
  hasDocusign: boolean;
  accredited: boolean;
}) {
  const [amount, setAmount] = useState<number>(Math.max(min, 1000));
  const tier = tierFor(amount);
  return (
    <form action={action} className="stack">
      <input type="hidden" name="offering_id" value={offeringId} />
      <div>
        <label htmlFor="amount">Amount</label>
        <input
          id="amount"
          name="amount"
          type="number"
          inputMode="numeric"
          min={min}
          step={100}
          required
          value={Number.isFinite(amount) ? amount : ''}
          onChange={(e) => setAmount(Number(e.target.value))}
        />
        <p className="hint">Minimum ${min.toLocaleString()}.</p>
      </div>
      <div className="row">
        {[500, 2500, 5000, 10000, 25000].filter((v) => v >= min).map((v) => (
          <button type="button" key={v} className="btn ghost sm" onClick={() => setAmount(v)}>
            ${v >= 1000 ? `${v / 1000}K` : v}
          </button>
        ))}
      </div>
      {tier && (
        <div className="card" style={{ background: 'var(--black)' }}>
          <p className="mono grey">Your tier</p>
          <p style={{ fontFamily: 'Archivo', fontWeight: 800, fontSize: 20, marginTop: 4 }}>{tier.name}</p>
          <p className="grey" style={{ fontSize: 14 }}>{tier.credit} · {tier.event}</p>
          {amount < 50000 && (
            <p className="hint">
              {(() => {
                const up = [...TIERS].reverse().find((t) => t.min > amount);
                return up ? `$${(up.min - amount).toLocaleString()} more reaches ${up.name}.` : null;
              })()}
            </p>
          )}
        </div>
      )}
      {!accredited && (
        <p className="hint">
          Non-accredited investors may be limited to a share of their income or net worth per offering. The offering
          documents set the exact limit.
        </p>
      )}
      <SubmitButton className="btn block" pending="Preparing documents…">
        {hasDocusign ? 'Continue to sign with DocuSign' : 'Request subscription documents'}
      </SubmitButton>
      <p className="hint">
        Nothing is charged here. You’ll sign the subscription agreement, then receive funding instructions by email.
      </p>
    </form>
  );
}
