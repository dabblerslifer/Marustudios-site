import { requireUser, isApproved } from '@/lib/auth';
import { MAIN_SITE_URL } from '@/lib/site';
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
          <a href={MAIN_SITE_URL} className="brand" aria-label="Maru Studio home">
            <span className="dot" />
            <span>MARU</span>
            <em>INVESTOR PORTAL</em>
          </a>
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
