import { NextResponse, type NextRequest } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase/server';

// Attachment on an investor update. Same access check as the update itself.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return new NextResponse('Sign in required', { status: 401 });

  const { data: u } = await supabase.from('updates').select('file_path').eq('id', id).maybeSingle();
  if (!u?.file_path) return new NextResponse('Not found', { status: 404 });

  const { data: signed, error } = await createServiceClient().storage.from('dataroom').createSignedUrl(u.file_path, 60);
  if (error || !signed) return new NextResponse('File unavailable', { status: 500 });
  return NextResponse.redirect(signed.signedUrl, { headers: { 'Cache-Control': 'no-store' } });
}
