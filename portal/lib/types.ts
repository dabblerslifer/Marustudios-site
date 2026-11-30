export type Role = 'investor' | 'admin';
export type InvestorStatus = 'pending' | 'approved' | 'declined';
export type OfferingStatus = 'draft' | 'coming_soon' | 'open' | 'closed' | 'funded';
export type SubscriptionStatus = 'started' | 'signed' | 'funded' | 'cancelled';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: Role;
  status: InvestorStatus;
  approved_at: string | null;
  admin_note: string | null;
  created_at: string;
}

export interface Offering {
  id: string;
  slug: string;
  title: string;
  kind: string;
  logline: string | null;
  description: string | null;
  status: OfferingStatus;
  target_raise: number | null;
  min_investment: number;
  budget: number | null;
  poster_url: string | null;
  docusign_url: string | null;
  director: string | null;
  production_company: string | null;
  sort: number;
  created_at: string;
  updated_at: string;
}

export interface DocumentRow {
  id: string;
  offering_id: string | null;
  folder: string;
  name: string;
  storage_path: string;
  access: 'approved' | 'investors';
  size_bytes: number | null;
  mime_type: string | null;
  created_at: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  offering_id: string;
  amount: number;
  tier: string | null;
  status: SubscriptionStatus;
  envelope_id: string | null;
  signed_at: string | null;
  created_at: string;
}

export interface Investment {
  id: string;
  user_id: string;
  offering_id: string;
  subscription_id: string | null;
  amount: number;
  tier: string | null;
  share_pct: number | null;
  funded_on: string;
  notes: string | null;
  created_at: string;
}

export interface Distribution {
  id: string;
  investment_id: string;
  amount: number;
  kind: string;
  paid_on: string;
  memo: string | null;
}

export interface Update {
  id: string;
  offering_id: string | null;
  title: string;
  body: string;
  file_path: string | null;
  file_name: string | null;
  audience: 'investors' | 'approved';
  published_at: string;
}
