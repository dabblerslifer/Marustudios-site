# Maru Studio — Investor Portal

Sign-in, investor questionnaire, offerings and data rooms behind a login, DocuSign subscriptions, portfolio tracking, distributions and investor updates.

- **App:** Next.js 16 (this folder), hosted on Vercel
- **Database, sign-in, file storage:** Supabase (Postgres with row-level security)
- **Signing:** DocuSign PowerForms, plus an optional Connect webhook that marks subscriptions signed automatically

The marketing site in the repo root stays on GitHub Pages. This folder deploys separately.

---

## What investors get

| Page | What it does |
|---|---|
| Sign up / sign in | Email + password, or a one-click emailed sign-in link. Password reset. |
| Investor profile | Questionnaire covering investing entity, address, accreditation basis, income and net worth bands, experience, interests and risk acknowledgments. New accounts are **pending** until an admin approves them. |
| Portfolio | Invested, distributions, % of capital returned, each position with share of the raise, subscriptions in progress, distribution history, latest updates. |
| Offerings | Every non-draft offering: poster, terms, raise progress, data room, updates. **Open** offerings show an Invest panel: choose an amount, see the perk tier, continue to DocuSign. |
| Data room | Company documents and every offering's documents. Files open via 60-second private links and every open is logged. Documents marked "Investors only" appear only to people with a signed or funded position. |
| Updates | Production updates and reports, with attachments. Can target a project's investors or all approved investors. |
| Account | Name, phone, password. Explains how distributions are paid (no bank numbers collected here). |

## What admins get (`/admin`)

- **Overview:** investors to review, funded vs target per offering, open subscriptions, recent data-room activity.
- **Investors:** search and filter, full questionnaire answers, approve / decline with private notes, grant admin, move subscriptions through *started → signed → funded* (marking funded creates the investment automatically), record investments made outside the portal, add or remove distributions.
- **Offerings:** create (starts as draft), edit every field, upload a poster, set the DocuSign PowerForm link, set status (`draft`, `coming_soon`, `open`, `closed`, `funded`), upload data-room files (any size the storage plan allows; files go straight from the browser to storage), set per-file access, post updates, see the cap table, and **record a distribution to all investors at once**, split pro rata to the cent.
- **Company docs & updates:** company-wide files and news for every approved investor.

## How access works

Enforced in the database, not just the screens (`supabase/migrations/0001_portal.sql`):

- Pending or declined accounts see no offerings, documents or updates.
- Draft offerings are visible to admins only.
- Investors see only their own subscriptions, investments and distributions.
- Investors can't approve themselves, make themselves admin, mark their own subscription signed, or create an investment.
- A subscription can only be started on an **open** offering at or above its minimum. *Coming soon* offerings can be reviewed but not subscribed to, which fits testing-the-waters rules.

---

## Setup (about 30 minutes)

### 1. Supabase
1. Create a project at [supabase.com](https://supabase.com). Pick the US East or Central region and save the database password.
2. **SQL Editor → New query** → paste all of `supabase/migrations/0001_portal.sql` → **Run**.
3. **Authentication → URL Configuration**
   - Site URL: your portal address (start with the Vercel URL from step 2, change it once your domain is live)
   - Redirect URLs: add `https://YOUR-PORTAL-DOMAIN/**`
4. **Authentication → Email Templates.** So links work even when opened on a different device, change each link:
   - *Confirm signup:* `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/questionnaire`
   - *Magic Link:* `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`
   - *Reset Password:* `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`
5. **Authentication → Emails → SMTP Settings.** Connect a real sender (Resend, Postmark or Google Workspace) so emails come from `@marustudios.com`. Supabase's built-in sender is rate-limited to a few emails an hour.
6. **Project Settings → API:** copy the Project URL, the `anon` key and the `service_role` key.

### 2. Vercel
1. [vercel.com](https://vercel.com) → **Add New → Project** → import `dabblerslifer/Marustudios-site`.
2. **Root Directory:** `portal`. The framework is detected as Next.js.
3. **Environment Variables:** add everything from `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` (your portal address)
   - `DOCUSIGN_SIGNER_ROLE` (default `Investor`), `DOCUSIGN_CONNECT_HMAC_KEY` (step 4)
4. **Deploy.** Then **Settings → Domains** → add `portal.marustudios.com` and create the CNAME record it shows at your DNS provider.

### 3. Make yourself admin
Sign up on the portal, confirm your email, then run this in the Supabase SQL editor:
```sql
update public.profiles set role = 'admin', status = 'approved'
where email = 'bbridges@marustudios.com';
```
The **Admin** tab appears on your next page load. From then on, you can make other admins from the investor page.

### 4. DocuSign
1. Build the subscription agreement as a **template** with one signer role named `Investor` (or whatever you set in `DOCUSIGN_SIGNER_ROLE`). Include the W-9, the investment amount field and payment instructions.
2. **Templates → your template → Create PowerForm.** Copy the PowerForm link and paste it into the offering's *DocuSign PowerForm link* field in `/admin`.
3. **Automatic "signed" status (optional):** Settings → **Connect** → Add configuration → Custom
   - URL: `https://YOUR-PORTAL-DOMAIN/api/docusign/connect`
   - Data format: **JSON**, with *Include recipients* checked
   - Trigger events: **Envelope Completed**
   - **Include HMAC signature:** on. Generate a key and paste it into Vercel as `DOCUSIGN_CONNECT_HMAC_KEY`, then redeploy.

   The webhook matches the signer's email to their most recent unsigned subscription. Anything it can't match, you mark *Signed* by hand in `/admin`.

### 5. First offering
`/admin/offerings` → **New offering** → fill in details, upload the poster and data-room files → set status to **Coming soon** while testing the waters, or **Open** once you can legally accept money.

---

## Day-to-day flow

1. An investor signs up and completes the profile. It appears under **Overview → Ready for review**.
2. You approve them. They now see offerings, the data room and updates.
3. They choose an amount on an open offering. A subscription is recorded as *started* and they sign in DocuSign. Connect marks it *signed*, or you do.
4. The money arrives. On their page, click **Funded**. The position appears in their portfolio with its share of the raise.
5. Revenue comes in. On the offering, use **Record a distribution to all investors** with the total, then pay through your bank. Everyone sees their share in their portfolio.
6. Post updates, with attachments, as production moves.

## Local development
```bash
cd portal
cp .env.example .env.local   # fill in your Supabase keys
npm install
npm run dev                  # http://localhost:3000
```

## Not in v1 (easy next steps)
- **Payments.** Distributions are recorded here and paid outside the portal. Plaid bank linking plus Dwolla or Stripe payouts can be added later.
- **Email alerts** for new updates and approvals (Resend, about 30 lines).
- **Two-factor sign-in** (Supabase supports TOTP; it needs a settings screen).
- **Document watermarking** with the viewer's name.
- **K-1 / tax document delivery** per investor. For now, upload them as "Investors only" files.

## Compliance notes
- Keep offerings **Coming soon** until you are legally able to accept investments under your chosen exemption (Reg A qualification, 506(c) with accreditation verification, or a Reg CF portal). The portal blocks subscriptions until an offering is **Open**.
- If you use 506(c), the questionnaire is **self-reported** and isn't enough on its own. Add third-party accreditation verification before accepting funds.
- The service-role key bypasses all access rules. Keep it only in Vercel's environment variables, never in the browser or in git.
