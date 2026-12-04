import { MAIN_SITE_URL } from '@/lib/site';

export default function AuthShell({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="auth">
      <div className="box">
        <a href={MAIN_SITE_URL} aria-label="Maru Studio home">
          <img className="logo" src="/logo-light.svg" alt="Maru Studio" />
        </a>
        <h1>{title}</h1>
        {sub && <p className="sub">{sub}</p>}
        {children}
      </div>
    </div>
  );
}
