'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function NavLinks({ links }: { links: { href: string; label: string; cls?: string }[] }) {
  const path = usePathname();
  return (
    <div className="navlinks">
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className={[l.cls, path === l.href || path.startsWith(l.href + '/') ? 'on' : ''].filter(Boolean).join(' ')}
        >
          {l.label}
        </Link>
      ))}
      <form action="/auth/signout" method="post">
        <button className="linkbtn" style={{ padding: '8px 12px', textDecoration: 'none', fontSize: 14 }}>Sign out</button>
      </form>
    </div>
  );
}
