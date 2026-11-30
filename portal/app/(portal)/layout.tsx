import Link from 'next/link';
import { requireUser, isApproved } from '@/lib/auth';
import NavLinks from '@/components/NavLinks';
import Legal from '@/components/Legal';

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireUser();
  const links = [
    { href: '/dashboard', label: 'Portfolio' },
    ...(isApproved(profile)
      ? [
          { href: '/offerings', label: 'Offerings' },
          { href: '/data-room', label: 'Data room' },
          { href: '/updates', label: 'Updates' },
        ]
      : [{ href: '/questionnaire', label: 'Investor profile' }]),
    { href: '/account', label: 'Account' },
    ...(profile.role === 'admin' ? [{ href: '/admin', label: 'Admin', cls: 'admin' }] : []),
  ];
  return (
    <>
      <header className="topbar">
        <div className="wrap">
          <Link href="/dashboard" className="brand">
            <span className="dot" />
            <span>MARU</span>
            <em>INVESTOR PORTAL</em>
          </Link>
          <NavLinks links={links} />
        </div>
      </header>
      <main>
        <div className="wrap">{children}</div>
      </main>
      <Legal />
    </>
  );
}
