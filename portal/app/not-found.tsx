import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="auth">
      <div className="box" style={{ textAlign: 'center' }}>
        <h1>Not found.</h1>
        <p className="sub">That page doesn’t exist or isn’t available to your account.</p>
        <Link className="btn" href="/dashboard">Back to your portfolio</Link>
      </div>
    </div>
  );
}
