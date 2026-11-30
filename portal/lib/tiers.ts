// Fan perks by commitment size. Mirrors the tiers on marustudios.com.
export const TIERS = [
  { min: 50000, name: 'Executive Producer', credit: 'Executive Producer credit', event: '4 premiere tickets, set visit, after-party' },
  { min: 25000, name: 'Co-Producer', credit: 'Co-Producer credit', event: '4 premiere tickets and a set visit' },
  { min: 10000, name: 'Associate Producer', credit: 'Associate Producer credit', event: '2 premiere tickets and the after-party' },
  { min: 5000, name: 'Premiere Circle', credit: 'Premiere Circle credit', event: '2 premiere tickets' },
  { min: 2500, name: 'Special Thanks', credit: 'Special Thanks credit', event: 'Private screening' },
  { min: 500, name: 'Extra', credit: 'End credits', event: 'Virtual screening' },
] as const;

export function tierFor(amount: number) {
  return TIERS.find((t) => amount >= t.min) ?? null;
}
