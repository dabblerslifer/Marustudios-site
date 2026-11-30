import { requireUser } from '@/lib/auth';
import Flash from '@/components/Flash';
import SubmitButton from '@/components/SubmitButton';
import { ACCREDITATION, ACKS, CHECK_SIZE, EXPERIENCE, GENRES, INCOME, INVESTING_AS, NET_WORTH, SOURCES, type Answers } from '@/lib/questionnaire';
import { saveQuestionnaire } from './actions';

export const metadata = { title: 'Investor profile' };

const STATES = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY PR'.split(' ');

function Select({ name, options, value, required = true }: { name: string; options: string[]; value?: string; required?: boolean }) {
  return (
    <select id={name} name={name} defaultValue={value ?? ''} required={required}>
      <option value="" disabled>Choose…</option>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

export default async function Questionnaire({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const { supabase, profile } = await requireUser();
  const { data: q } = await supabase.from('questionnaires').select('answers').eq('user_id', profile.id).maybeSingle();
  const a: Answers = q?.answers ?? {};
  const has = (list: string[] | undefined, v: string) => !!list?.includes(v);

  return (
    <div style={{ maxWidth: 760 }}>
      <div className="pagehead">
        <p className="mono">Investor profile</p>
        <h1>Tell us about you.</h1>
        <p className="lede">
          We review every investor before opening offerings and the data room. Your answers stay private to Maru’s
          team. Bank and tax details are collected later, in your signed subscription documents.
        </p>
      </div>
      <Flash error={sp.error} />
      <form action={saveQuestionnaire} className="card">
        <fieldset style={{ borderTop: 0, paddingTop: 0 }}>
          <legend>About you</legend>
          <div className="grid2">
            <div>
              <label htmlFor="full_name">Full legal name *</label>
              <input id="full_name" name="full_name" type="text" required defaultValue={profile.full_name ?? ''} />
            </div>
            <div>
              <label htmlFor="phone">Phone</label>
              <input id="phone" name="phone" type="tel" defaultValue={a.phone ?? profile.phone ?? ''} />
            </div>
          </div>
          <div className="grid2 field">
            <div>
              <label htmlFor="investing_as">Investing as *</label>
              <Select name="investing_as" options={INVESTING_AS} value={a.investing_as} />
            </div>
            <div>
              <label htmlFor="entity_name">Entity or trust name (if not individual)</label>
              <input id="entity_name" name="entity_name" type="text" defaultValue={a.entity_name ?? ''} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="street">Mailing address</label>
            <input id="street" name="street" type="text" autoComplete="street-address" defaultValue={a.street ?? ''} />
          </div>
          <div className="grid3 field">
            <div><label htmlFor="city">City</label><input id="city" name="city" type="text" defaultValue={a.city ?? ''} /></div>
            <div><label htmlFor="state">State *</label><Select name="state" options={STATES} value={a.state} /></div>
            <div><label htmlFor="zip">ZIP</label><input id="zip" name="zip" type="text" defaultValue={a.zip ?? ''} /></div>
          </div>
          <div className="field">
            <label htmlFor="us_person">Are you a U.S. citizen or resident? *</label>
            <Select name="us_person" options={['Yes', 'No']} value={a.us_person} />
          </div>
        </fieldset>

        <fieldset>
          <legend>Accredited status</legend>
          <p className="grey" style={{ marginBottom: 14, fontSize: 15 }}>
            Check every one that applies. Some offerings are open to everyone with limits on how much non-accredited
            investors can put in; others are for accredited investors only. *
          </p>
          <div className="stack">
            {ACCREDITATION.map((o) => (
              <label className="check" key={o.v}>
                <input type="checkbox" name="accreditation" value={o.v} defaultChecked={has(a.accreditation, o.v)} />
                <span>{o.l}</span>
              </label>
            ))}
          </div>
          <div className="grid2 field" style={{ marginTop: 22 }}>
            <div><label htmlFor="income">Annual income *</label><Select name="income" options={INCOME} value={a.income} /></div>
            <div><label htmlFor="net_worth">Net worth, excluding your home *</label><Select name="net_worth" options={NET_WORTH} value={a.net_worth} /></div>
          </div>
        </fieldset>

        <fieldset>
          <legend>Experience</legend>
          <div className="grid2">
            <div><label htmlFor="experience">Private investments you’ve made *</label><Select name="experience" options={EXPERIENCE} value={a.experience} /></div>
            <div><label htmlFor="film_before">Invested in a film or show before?</label><Select name="film_before" options={['Yes', 'No']} value={a.film_before} required={false} /></div>
          </div>
          <div className="grid2 field">
            <div>
              <label htmlFor="horizon">Comfortable with money tied up 3–7 years? *</label>
              <Select name="horizon" options={['Yes', 'Not sure', 'No']} value={a.horizon} />
            </div>
            <div><label htmlFor="check_size">Typical amount per project</label><Select name="check_size" options={CHECK_SIZE} value={a.check_size} required={false} /></div>
          </div>
        </fieldset>

        <fieldset>
          <legend>What you’d like to back</legend>
          <div className="chips">
            {GENRES.map((g) => (
              <label className="check" key={g}>
                <input type="checkbox" name="genres" value={g} defaultChecked={has(a.genres, g)} />
                <span>{g}</span>
              </label>
            ))}
          </div>
          <div className="grid2 field" style={{ marginTop: 20 }}>
            <div>
              <label htmlFor="perks">Which matters more to you?</label>
              <Select name="perks" options={['Financial return', 'Credits & premieres', 'Both equally']} value={a.perks} required={false} />
            </div>
            <div><label htmlFor="source">How did you hear about Maru?</label><Select name="source" options={SOURCES} value={a.source} required={false} /></div>
          </div>
          <div className="field">
            <label htmlFor="referrer">Referred by (optional)</label>
            <input id="referrer" name="referrer" type="text" defaultValue={a.referrer ?? ''} />
          </div>
        </fieldset>

        <fieldset>
          <legend>Acknowledgments</legend>
          <div className="stack">
            {ACKS.map((o) => (
              <label className="check" key={o.v}>
                <input type="checkbox" name="acks" value={o.v} required defaultChecked={has(a.acks, o.v)} />
                <span>{o.l}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div style={{ marginTop: 30 }}>
          <SubmitButton pending="Saving…">{q ? 'Save changes' : 'Submit for review'}</SubmitButton>
        </div>
      </form>
    </div>
  );
}
