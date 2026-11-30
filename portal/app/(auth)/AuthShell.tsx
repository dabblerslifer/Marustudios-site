import Link from 'next/link';

export default function AuthShell({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="auth">
      <div className="box">
        <Link href="https://marustudios.com" aria-label="Maru Studio">
          <img className="logo" src="/logo-light.svg" alt="Maru Studio" />
        </Link>
        <h1>{title}</h1>
        {sub && <p className="sub">{sub}</p>}
        {children}
      </div>
    </div>
  );
}
