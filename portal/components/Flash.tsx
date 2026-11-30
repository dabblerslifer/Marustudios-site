export default function Flash({ ok, error, info }: { ok?: string; error?: string; info?: string }) {
  if (error) return <div className="flash err" role="alert">{error}</div>;
  if (ok) return <div className="flash ok" role="status">{ok}</div>;
  if (info) return <div className="flash info">{info}</div>;
  return null;
}
