import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { date } from '@/lib/format';
import Flash from '@/components/Flash';
import Pill from '@/components/Pill';
import SubmitButton from '@/components/SubmitButton';
import { changePassword, saveProfile } from './actions';

export const metadata = { title: 'Account' };

export default async function Account({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { profile } = await requireUser();
  return (
    <div style={{ maxWidth: 760 }}>
      <div className="pagehead">
        <p className="mono">Account</p>
        <h1>Your account.</h1>
      </div>
      <Flash ok={sp.ok} error={sp.error} info={sp.reset ? 'Choose a new password below.' : undefined} />
      <div className="stack-lg">
        <section className="card">
          <div className="between" style={{ marginBottom: 16 }}>
            <h2>Profile</h2>
            <Pill status={profile.role === 'admin' ? 'approved' : profile.status} label={profile.role === 'admin' ? 'Admin' : undefined} />
          </div>
          <form action={saveProfile}>
            <div className="grid2">
              <div><label htmlFor="full_name">Full legal name</label><input id="full_name" name="full_name" type="text" defaultValue={profile.full_name ?? ''} /></div>
              <div><label htmlFor="phone">Phone</label><input id="phone" name="phone" type="tel" defaultValue={profile.phone ?? ''} /></div>
            </div>
            <div className="field">
              <label>Email</label>
              <input type="email" value={profile.email} disabled readOnly />
              <p className="hint">To change your sign-in email, write to bbridges@marustudios.com. Member since {date(profile.created_at)}.</p>
            </div>
            <div className="field"><SubmitButton className="btn ghost" pending="Saving…">Save profile</SubmitButton></div>
          </form>
          <p style={{ marginTop: 18 }}><Link href="/questionnaire">Edit your investor profile →</Link></p>
        </section>

        <section className="card" id="password">
          <h2 style={{ marginBottom: 16 }}>{sp.reset ? 'Set a new password' : 'Change password'}</h2>
          <form action={changePassword}>
            <div className="grid2">
              <div><label htmlFor="password">New password</label><input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required /></div>
              <div><label htmlFor="confirm">Confirm</label><input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={10} required /></div>
            </div>
            <div className="field"><SubmitButton className="btn ghost" pending="Updating…">Update password</SubmitButton></div>
          </form>
        </section>

        <section className="card">
          <h2>Distributions</h2>
          <p className="grey" style={{ marginTop: 8 }}>
            Distributions are paid by ACH or check to the account named in your subscription documents. To change where
            you’re paid, email bbridges@marustudios.com and we’ll send a secure form. We never ask for bank account
            numbers by email or phone.
          </p>
        </section>
      </div>
    </div>
  );
}
