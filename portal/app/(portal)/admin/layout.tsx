import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div>
      <div className="row" style={{ marginBottom: 26, gap: 6 }}>
        <span className="mono red" style={{ marginRight: 10 }}>Admin</span>
        <Link className="btn ghost sm" href="/admin">Overview</Link>
        <Link className="btn ghost sm" href="/admin/investors">Investors</Link>
        <Link className="btn ghost sm" href="/admin/offerings">Offerings</Link>
        <Link className="btn ghost sm" href="/admin/company">Company docs & updates</Link>
      </div>
      {children}
    </div>
  );
}
