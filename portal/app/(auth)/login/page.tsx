import Link from 'next/link';
import AuthShell from '../AuthShell';
import Flash from '@/components/Flash';
import SubmitButton from '@/components/SubmitButton';
import { magicLink, signIn } from '../actions';

export const metadata = { title: 'Sign in' };

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  return (
    <AuthShell title="Investor sign in" sub="Offerings, data rooms and your portfolio.">
      <Flash ok={sp.ok} error={sp.error} />
      <form action={signIn}>
        <input type="hidden" name="next" value={sp.next ?? ''} />
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required defaultValue={sp.email ?? ''} />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required />
        </div>
        <div className="field">
          <SubmitButton className="btn block" pending="Signing in…">Sign in</SubmitButton>
        </div>
      </form>
      <div className="divider">or</div>
      <form action={magicLink}>
        <input type="hidden" name="next" value={sp.next ?? ''} />
        <input type="email" name="email" placeholder="you@email.com" aria-label="Email for sign-in link" required defaultValue={sp.email ?? ''} />
        <div style={{ marginTop: 10 }}>
          <SubmitButton className="btn ghost block" pending="Sending…">Email me a sign-in link</SubmitButton>
        </div>
      </form>
      <p className="grey" style={{ textAlign: 'center', marginTop: 26, fontSize: 14 }}>
        New to Maru? <Link href="/signup">Create an account</Link> · <Link href="/forgot">Forgot password</Link>
      </p>
    </AuthShell>
  );
}
