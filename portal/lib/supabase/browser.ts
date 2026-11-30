'use client';
import { createClient } from '@supabase/supabase-js';

let client: ReturnType<typeof createClient> | null = null;
/** Anonymous browser client, used only to send files to signed upload URLs. */
export function browserClient() {
  client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  return client;
}
