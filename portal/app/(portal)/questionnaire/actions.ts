'use server';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { ACKS, type Answers } from '@/lib/questionnaire';

const s = (f: FormData, k: string) => String(f.get(k) ?? '').trim().slice(0, 300);

export async function saveQuestionnaire(form: FormData) {
  const { supabase, profile } = await requireUser();
  const answers: Answers = {
    investing_as: s(form, 'investing_as'),
    entity_name: s(form, 'entity_name'),
    phone: s(form, 'phone'),
    street: s(form, 'street'),
    city: s(form, 'city'),
    state: s(form, 'state'),
    zip: s(form, 'zip'),
    us_person: s(form, 'us_person'),
    accreditation: form.getAll('accreditation').map(String),
    income: s(form, 'income'),
    net_worth: s(form, 'net_worth'),
    experience: s(form, 'experience'),
    film_before: s(form, 'film_before'),
    horizon: s(form, 'horizon'),
    check_size: s(form, 'check_size'),
    genres: form.getAll('genres').map(String),
    perks: s(form, 'perks'),
    source: s(form, 'source'),
    referrer: s(form, 'referrer'),
    acks: form.getAll('acks').map(String),
  };

  const missing =
    !answers.investing_as || !answers.state || !answers.us_person || !answers.accreditation?.length ||
    !answers.income || !answers.net_worth || !answers.experience || !answers.horizon;
  if (missing) redirect('/questionnaire?error=' + encodeURIComponent('Please answer every required question.'));
  if (ACKS.some((a) => !answers.acks?.includes(a.v))) {
    redirect('/questionnaire?error=' + encodeURIComponent('Please confirm each acknowledgment at the bottom.'));
  }
  // "None" can't be combined with an accreditation basis.
  if (answers.accreditation!.includes('none') && answers.accreditation!.length > 1) {
    answers.accreditation = answers.accreditation!.filter((a) => a !== 'none');
  }
  const accredited = !answers.accreditation!.includes('none');

  const full_name = s(form, 'full_name');
  await supabase.from('profiles').update({ full_name: full_name || profile.full_name, phone: answers.phone || null }).eq('id', profile.id);

  const { error } = await supabase
    .from('questionnaires')
    .upsert({ user_id: profile.id, answers, accredited }, { onConflict: 'user_id' });
  if (error) redirect('/questionnaire?error=' + encodeURIComponent('We couldn’t save that. Please try again.'));

  redirect('/dashboard?ok=' + encodeURIComponent('Thanks. Your investor profile is saved.'));
}
