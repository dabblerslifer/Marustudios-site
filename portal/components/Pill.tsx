import { STATUS_LABEL } from '@/lib/format';

export default function Pill({ status, label }: { status: string; label?: string }) {
  return <span className={`pill ${status}`}>{label ?? STATUS_LABEL[status] ?? status}</span>;
}
