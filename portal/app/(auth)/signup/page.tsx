import Link from 'next/link';
import AuthShell from '../AuthShell';
import Flash from '@/components/Flash';
import SubmitButton from '@/components/SubmitButton';
import { signUp } from '../actions';

export const metadata = { title: 'Create an account' };

export default async function Signup({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  return (
    <AuthShell title="Create your account" sub="Two minutes now, then a short investor profile. Projects start at $500.">
      <Flash error={sp.error} />
      <form action={signUp}>
        <div className="field">
          <label htmlFor="full_name">Full legal name</label>
          <input id="full_name" name="full_name" type="text" autoComplete="name" required defaultValue={sp.full_name ?? ''} />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required defaultValue={sp.email ?? ''} />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required />
          <p className="hint">At least 10 characters.</p>
        </div>
        <div className="field">
          <label className="check">
            <input type="checkbox" name="agree" required />
            <span>
              I understand film and TV investments are high risk and illiquid, and that creating an account is not an
              investment or a commitment to invest.
            </span>
          </label>
        </div>
        <div className="field">
          <SubmitButton className="btn block" pending="Creating account…">Create account</SubmitButton>
        </div>
      </form>
      <p className="grey" style={{ textAlign: 'center', marginTop: 26, fontSize: 14 }}>
        Already have an account? <Link href="/login">Sign in</Link>
      </p>
    </AuthShell>
  );
}
