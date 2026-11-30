'use client';
import { browserClient } from '@/lib/supabase/browser';
import { prepareUpload } from '@/app/(portal)/admin/actions';

export async function uploadFile(bucket: 'dataroom' | 'media', prefix: string, file: File) {
  const { path, token, publicUrl } = await prepareUpload({ bucket, prefix, name: file.name });
  const { error } = await browserClient()
    .storage.from(bucket)
    .uploadToSignedUrl(path, token, file, { contentType: file.type || 'application/octet-stream' });
  if (error) throw new Error(`${file.name}: ${error.message}`);
  return { path, publicUrl };
}
