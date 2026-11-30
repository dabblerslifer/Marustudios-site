import { NextResponse, type NextRequest } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase/server';

// Opens a data-room file. Row-level security decides whether this user may see
// the document; only then is a 60-second signed link issued and the view logged.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const uid = claims?.claims?.sub;
  if (!uid) return new NextResponse('Sign in required', { status: 401 });

  const { data: doc } = await supabase.from('documents').select('id, name, storage_path').eq('id', id).maybeSingle();
  if (!doc) return new NextResponse('Not found', { status: 404 });

  const { data: signed, error } = await createServiceClient()
    .storage.from('dataroom')
    .createSignedUrl(doc.storage_path, 60);
  if (error || !signed) return new NextResponse('File unavailable', { status: 500 });

  await supabase.from('document_views').insert({ document_id: doc.id, user_id: uid });
  return NextResponse.redirect(signed.signedUrl, { headers: { 'Cache-Control': 'no-store' } });
}
