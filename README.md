# Maru Studio: fan waitlist site

A single-page site (no build step) for Maru Studio's fan waitlist. Host it free on GitHub Pages.

## Go live on GitHub Pages
1. Push these files to the repo's `main` branch.
2. In the repo, go to Settings › Pages. Under "Build and deployment", choose "Deploy from a branch", then `main` and `/ (root)`.
3. The site is live at `https://<account>.github.io/<repo>/` within a minute or two.

## Pages
- `index.html`: the fan waitlist
- `offerings.html`: the slate of current and upcoming offerings
- `projectionist.html`: Offering 01, The Projectionist (coming soon, reserve-a-spot form). Images in `img/projectionist/`
- `example.html`: an interactive walkthrough of a hypothetical deal
- `learn.html`: a plain-English guide to film finance
- `faq.html`: frequently asked questions
- `apply.html`: filmmaker due diligence application (posts to Formspree; file uploads need a paid Formspree plan)
- `site.css`: shared styles

## Turn on the sign-up form
GitHub Pages can't store form entries, so the form posts to Formspree (free up to 50 sign-ups a month; paid plans go higher).
1. Create a free account at formspree.io and make a new form.
2. Copy the form's endpoint, which looks like `https://formspree.io/f/abcdwxyz`.
3. In `index.html`, it is set in `const FORM_ENDPOINT` near the bottom (currently connected).
4. Entries arrive by email and can be exported to CSV, or connected to Google Sheets or Mailchimp.

Until the endpoint is set, the form asks people to email bbridges@marustudios.com.

## Custom domain
To serve it at `marustudios.com`, add the domain under Settings › Pages, then point the domain's DNS at GitHub Pages (four A records, or a CNAME for `www`). Tick "Enforce HTTPS" once it verifies.

## Referral tracking
Share links can add `?ref=name`. The value is saved with each sign-up, so you can see who referred whom.

## Before launch
Have securities counsel review the copy and the legal notice at the bottom of the page before the site goes public.

## Investor portal

The `portal/` folder is a separate app (Next.js + Supabase) for investor sign-in, the questionnaire, offerings and data rooms, DocuSign subscriptions and portfolio tracking. It deploys to Vercel, not GitHub Pages. Setup steps are in [`portal/README.md`](portal/README.md).
