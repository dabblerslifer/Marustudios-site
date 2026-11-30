import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';

/**
 * DocuSign Connect webhook. When an investor finishes signing a PowerForm,
 * DocuSign posts here and their most recent unsigned subscription is marked
 * "signed". Requires HMAC signing to be on in the Connect configuration.
 */
export async function POST(req: NextRequest) {
  const key = process.env.DOCUSIGN_CONNECT_HMAC_KEY;
  if (!key) return new NextResponse('Webhook not configured', { status: 503 });

  const raw = await req.text();
  const expected = createHmac('sha256', key).update(raw, 'utf8').digest();
  const provided = [1, 2, 3, 4, 5]
    .map((n) => req.headers.get(`x-docusign-signature-${n}`))
    .filter((h): h is string => !!h)
    .map((h) => Buffer.from(h, 'base64'));
  const valid = provided.some((p) => p.length === expected.length && timingSafeEqual(p, expected));
  if (!valid) return new NextResponse('Invalid signature', { status: 401 });

  let body: any;
  try {
    body = JSON.parse(raw);
  } catch {
    return new NextResponse('Expected JSON (set Connect data format to JSON)', { status: 400 });
  }

  const event: string = body?.event ?? '';
  if (event !== 'envelope-completed') return NextResponse.json({ ignored: event });

  const envelopeId: string | undefined = body?.data?.envelopeId;
  const signers: any[] = body?.data?.envelopeSummary?.recipients?.signers ?? [];
  const emails = [...new Set(signers.map((s) => String(s.email ?? '').toLowerCase()).filter(Boolean))];
  if (!envelopeId || !emails.length) return NextResponse.json({ ignored: 'no envelope or signers' });

  const db = createServiceClient();
  const { data: already } = await db.from('subscriptions').select('id').eq('envelope_id', envelopeId).maybeSingle();
  if (already) return NextResponse.json({ ok: true, duplicate: true });

  const { data: people } = await db.from('profiles').select('id, email').in('email', emails);
  const matched: string[] = [];
  for (const p of people ?? []) {
    const { data: sub } = await db
      .from('subscriptions')
      .select('id')
      .eq('user_id', p.id)
      .eq('status', 'started')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (sub) {
      await db.from('subscriptions').update({ status: 'signed', envelope_id: envelopeId, signed_at: new Date().toISOString() }).eq('id', sub.id);
      matched.push(sub.id);
    }
  }
  // Unmatched envelopes (e.g., signed with a different email) are left for an admin to mark by hand.
  return NextResponse.json({ ok: true, matched });
}
