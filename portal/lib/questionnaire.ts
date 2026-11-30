// Investor profile questions. Admin screens use the same labels to display answers.
export const INVESTING_AS = ['Individual', 'Joint (spouse or partner)', 'Trust', 'LLC or corporation', 'IRA or self-directed retirement account', 'Other entity'];

export const ACCREDITATION = [
  { v: 'income', l: 'Income over $200K in each of the last two years ($300K with a spouse or partner), expected again this year' },
  { v: 'net_worth', l: 'Net worth over $1 million, alone or with a spouse or partner, not counting your primary home' },
  { v: 'license', l: 'I hold a Series 7, 65 or 82 license in good standing' },
  { v: 'entity_assets', l: 'Investing through an entity with more than $5 million in assets' },
  { v: 'entity_owners', l: 'Investing through an entity whose owners are all accredited' },
  { v: 'none', l: 'None of these apply to me' },
];

export const INCOME = ['Under $75K', '$75K–$150K', '$150K–$200K', '$200K–$300K', '$300K–$500K', '$500K–$1M', 'Over $1M'];
export const NET_WORTH = ['Under $250K', '$250K–$500K', '$500K–$1M', '$1M–$2.5M', '$2.5M–$5M', '$5M–$10M', 'Over $10M'];
export const EXPERIENCE = ['None', '1–3 private investments', '4–10 private investments', 'More than 10'];
export const CHECK_SIZE = ['$500–$2,500', '$2,500–$10K', '$10K–$25K', '$25K–$50K', '$50K+'];
export const GENRES = ['Horror & thriller', 'Drama', 'Comedy', 'Romance', 'Sci-fi & fantasy', 'Documentary', 'Faith & family', 'Series & TV'];
export const SOURCES = ['Friend or family', 'Social media', 'Event or screening', 'Film school or festival', 'Press', 'Search', 'Other'];

export const ACKS = [
  { v: 'risk', l: 'I understand I could lose my entire investment.' },
  { v: 'illiquid', l: 'I understand my investment is illiquid. I may not be able to sell it, and returns, if any, can take several years.' },
  { v: 'no_guarantee', l: 'I understand there is no guarantee a project will be completed, distributed or profitable.' },
  { v: 'rev_share', l: 'I understand I’m buying a share of a project’s revenue, not ownership of the film or its rights.' },
  { v: 'docs', l: 'I will read each project’s offering documents before investing.' },
];

export type Answers = {
  investing_as?: string;
  entity_name?: string;
  phone?: string;
  street?: string;
  city?: string;
  state?: string;
  zip?: string;
  us_person?: string;
  accreditation?: string[];
  income?: string;
  net_worth?: string;
  experience?: string;
  film_before?: string;
  horizon?: string;
  check_size?: string;
  genres?: string[];
  perks?: string;
  source?: string;
  referrer?: string;
  acks?: string[];
};
