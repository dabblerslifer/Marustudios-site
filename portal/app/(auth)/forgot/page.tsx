import Link from 'next/link';
import AuthShell from '../AuthShell';
import Flash from '@/components/Flash';
import SubmitButton from '@/components/SubmitButton';
import { forgotPassword } from '../actions';

export const metadata = { title: 'Reset password' };

export default async function Forgot({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  return (
    <AuthShell title="Reset your password" sub="We’ll email you a link to set a new one.">
      <Flash ok={sp.ok} error={sp.error} />
      <form action={forgotPassword}>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required />
        </div>
        <div className="field">
          <SubmitButton className="btn block" pending="Sending…">Send reset link</SubmitButton>
        </div>
      </form>
      <p className="grey" style={{ textAlign: 'center', marginTop: 26, fontSize: 14 }}>
        <Link href="/login">Back to sign in</Link>
      </p>
    </AuthShell>
  );
}
