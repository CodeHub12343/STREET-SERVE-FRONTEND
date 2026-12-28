'use client';

/**
 * The only form on the Future Entrepreneurs page: an interest list for ADULTS.
 *
 * Four lists — parent or guardian, supplier, sponsor, school or organisation. It asks for the
 * adult's own contact details and nothing about any child: no name, age, school or location.
 * "I'm 18 or older" and "contact me" are both required and unticked by default.
 *
 * The response is the same whether or not someone was already on the list.
 */
import { useCallback, useId, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import styled from 'styled-components';
import { Banner } from '@/components/feedback/Banner';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { Select } from '@/components/primitives/Select';
import { TextArea } from '@/components/primitives/TextArea';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import { AppApiError } from '@/lib/api/errors';
import { isMapDemo } from '@/lib/env';
import { Turnstile, TURNSTILE_SITE_KEY } from '@/components/forms/Turnstile';
import { display } from '@/features/marketing/landing/kit/type';
import { paint } from '@/features/marketing/landing/palette';
import { youthContent as c } from '../content';

export type InterestRole = 'guardian' | 'supplier' | 'sponsor' | 'organisation';

const ROLES: Array<{ value: InterestRole; label: string; help: string }> = [
  { value: 'guardian', label: 'Parent or guardian', help: 'Hear when families can apply.' },
  { value: 'supplier', label: 'Product supplier', help: 'Manufacturers, wholesalers and retailers.' },
  { value: 'sponsor', label: 'Sponsor', help: 'Businesses and individuals who’d fund young entrepreneurs.' },
  { value: 'organisation', label: 'School or organisation', help: 'Schools, churches, teams and nonprofits.' },
];

const ORG_TYPES = [
  { value: 'school', label: 'School' },
  { value: 'church', label: 'Church' },
  { value: 'youth_group', label: 'Youth group' },
  { value: 'nonprofit', label: 'Nonprofit' },
  { value: 'sports_team', label: 'Sports team' },
  { value: 'other', label: 'Other' },
];

const CATEGORIES = [
  { value: 'apparel', label: 'Clothing and apparel' },
  { value: 'packaged_snacks', label: 'Packaged snacks' },
  { value: 'games_toys', label: 'Games and toys' },
  { value: 'arts_crafts', label: 'Arts and crafts' },
  { value: 'seasonal', label: 'Seasonal products' },
  { value: 'educational', label: 'Educational products' },
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ZIP = /^\d{5}(-\d{4})?$/;

export function InterestForm() {
  const headingId = useId();
  const program = useQuery({
    queryKey: ['youth', 'program'],
    queryFn: () => api.get<{ captchaRequired: boolean; enrollmentOpen: false }>(endpoints.youth.program),
    staleTime: 5 * 60_000,
    enabled: !isMapDemo,
  });
  const [role, setRole] = useState<InterestRole>('guardian');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [zip, setZip] = useState('');
  const [orgName, setOrgName] = useState('');
  const [orgType, setOrgType] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [level, setLevel] = useState('');
  const [message, setMessage] = useState('');
  const [adult, setAdult] = useState(false);
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [touched, setTouched] = useState(false);
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [errorText, setErrorText] = useState('');
  const onToken = useCallback((t: string | null) => setToken(t), []);

  const needsCaptcha = Boolean(program.data?.captchaRequired) && Boolean(TURNSTILE_SITE_KEY);
  const needsOrg = role === 'supplier' || role === 'organisation';
  const errors = {
    name: !name.trim() ? 'Enter your name.' : '',
    email: !EMAIL.test(email.trim()) ? 'Enter a valid email address.' : '',
    zip: zip.trim() && !ZIP.test(zip.trim()) ? 'Enter a 5-digit ZIP code, or leave it empty.' : '',
    orgName: needsOrg && orgName.trim().length < 2 ? 'Enter the business or organisation name.' : '',
    orgType: role === 'organisation' && !orgType ? 'Choose the type of organisation.' : '',
    adult: !adult ? 'This list is for adults (18 or older) only.' : '',
    consent: !consent ? 'Tick this so we can contact you.' : '',
    captcha: needsCaptcha && !token ? 'Complete the check above the button.' : '',
  };
  const valid = Object.values(errors).every((e) => !e);
  const show = (m: string) => (touched && m ? m : undefined);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!valid || state === 'sending') return;
    if (isMapDemo) {
      setErrorText('This is a demo build, so sign-ups are not sent.');
      return;
    }
    setState('sending');
    setErrorText('');
    try {
      await api.post(endpoints.youth.interest, {
        role,
        name: name.trim(),
        email: email.trim(),
        ...(zip.trim() ? { zip: zip.trim() } : {}),
        ...((needsOrg || role === 'sponsor') && orgName.trim() ? { organisationName: orgName.trim() } : {}),
        ...(role === 'organisation' && orgType ? { organisationType: orgType } : {}),
        ...(role === 'supplier' && categories.length ? { productCategories: categories } : {}),
        ...(role === 'sponsor' && level ? { sponsorLevel: level } : {}),
        ...(message.trim() ? { message: message.trim() } : {}),
        adultConfirmed: true,
        contactConsent: true,
        source: 'future-entrepreneurs',
        ...(token ? { captchaToken: token } : {}),
        ...(website ? { website } : {}),
      });
      setState('sent');
    } catch (err) {
      setState('idle');
      setToken(null);
      setResetKey((k) => k + 1);
      setErrorText(
        err instanceof AppApiError && err.status === 429
          ? 'Too many attempts — please wait a minute and try again.'
          : 'We couldn’t add you just now. Please try again.',
      );
    }
  }

  if (state === 'sent') {
    return (
      <Wrap id="interest" aria-labelledby={headingId}>
        <H2 id={headingId}>{c.interestTitle}</H2>
        <Banner tone="success" title="You’re on the list">
          Thanks — we’ll email {email.trim()} when there’s news. Nothing else happens until the program opens.
        </Banner>
      </Wrap>
    );
  }

  return (
    <Wrap id="interest" aria-labelledby={headingId}>
      <H2 id={headingId}>{c.interestTitle}</H2>
      <Lede>{c.interestLede}</Lede>
      <Form onSubmit={(e) => void submit(e)} noValidate>
        <Fieldset>
          <legend>I’m interested as a</legend>
          <Roles>
            {ROLES.map((r) => (
              <RoleOption key={r.value} data-checked={role === r.value}>
                <input type="radio" name="youth-role" value={r.value} checked={role === r.value} onChange={() => setRole(r.value)} />
                <span>
                  <strong>{r.label}</strong>
                  <small>{r.help}</small>
                </span>
              </RoleOption>
            ))}
          </Roles>
        </Fieldset>

        <Input label="Your name" required autoComplete="name" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} error={show(errors.name)} />
        <Input label="Your email" type="email" required autoComplete="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} error={show(errors.email)} />
        <Input label="ZIP code (optional)" inputMode="numeric" autoComplete="postal-code" maxLength={10} value={zip} onChange={(e) => setZip(e.target.value)} error={show(errors.zip)} />

        {needsOrg || role === 'sponsor' ? (
          <Input
            label={role === 'sponsor' ? 'Business name (optional)' : role === 'supplier' ? 'Business name' : 'Organisation name'}
            required={needsOrg}
            autoComplete="organization"
            maxLength={160}
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            error={show(errors.orgName)}
          />
        ) : null}
        {role === 'organisation' ? (
          <Select label="Type of organisation" required value={orgType} onChange={(e) => setOrgType(e.target.value)} placeholder="Choose one" options={ORG_TYPES} error={show(errors.orgType)} />
        ) : null}
        {role === 'sponsor' ? (
          <Select
            label="Level you might consider (optional)"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            placeholder="Not sure yet"
            options={c.sponsorLevels.map((l) => ({ value: l.slug, label: `${l.label} — ${l.amount}` }))}
          />
        ) : null}
        {role === 'supplier' ? (
          <Fieldset>
            <legend>Products you could supply (optional)</legend>
            {CATEGORIES.map((cat) => (
              <Check key={cat.value}>
                <input
                  type="checkbox"
                  checked={categories.includes(cat.value)}
                  onChange={(e) => setCategories((cur) => (e.target.checked ? [...cur, cat.value] : cur.filter((x) => x !== cat.value)))}
                />
                {cat.label}
              </Check>
            ))}
          </Fieldset>
        ) : null}

        <Full>
          <TextArea label="Anything you’d like us to know? (optional)" rows={3} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} hint="Please don’t include a child’s name, age, school or any other details about them." />
        </Full>

        <Fieldset>
          <Check>
            <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
            I’m 18 or older.
          </Check>
          {touched && errors.adult ? <ErrorText role="alert">{errors.adult}</ErrorText> : null}
          <Check>
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            StreetServes may email me about the Future Entrepreneurs program. I can ask to be removed at any time.
          </Check>
          {touched && errors.consent ? <ErrorText role="alert">{errors.consent}</ErrorText> : null}
        </Fieldset>

        <Honeypot aria-hidden="true">
          <label>
            Website
            <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </label>
        </Honeypot>

        {needsCaptcha ? (
          <Full>
            <Turnstile onToken={onToken} resetKey={resetKey} />
            {touched && errors.captcha ? <ErrorText role="alert">{errors.captcha}</ErrorText> : null}
          </Full>
        ) : null}
        {errorText ? (
          <Full>
            <Banner tone="danger">{errorText}</Banner>
          </Full>
        ) : null}
        <Full>
          <Button type="submit" loading={state === 'sending'} fullWidth>
            Join the interest list
          </Button>
          <Small>
            See our <a href="/privacy">Privacy Policy</a>.
          </Small>
        </Full>
      </Form>
    </Wrap>
  );
}

const Wrap = styled.section`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
  scroll-margin-top: 96px;
  padding: 24px 18px;
  border-radius: 28px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  box-shadow: inset 0 0 0 1.5px ${({ theme }) => theme.color.line2};
  ${({ theme }) => theme.media.sm} {
    padding: 36px;
  }
`;

const H2 = styled.h2`
  ${display}
  font-size: clamp(30px, 8vw, 46px);
`;

const Lede = styled.p`
  font-size: 15px;
  color: ${({ theme }) => theme.color.textSecondary};
`;

const Form = styled.form`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
  grid-template-columns: minmax(0, 1fr);
  @media (min-width: 640px) {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
`;

const Full = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[2]}px;
  @media (min-width: 640px) {
    grid-column: 1 / -1;
  }
`;

const Fieldset = styled.fieldset`
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  border: 0;
  min-width: 0;
  @media (min-width: 640px) {
    grid-column: 1 / -1;
  }
  legend {
    font-size: 14px;
    font-weight: 700;
    margin-bottom: 4px;
  }
`;

const Roles = styled.div`
  display: grid;
  gap: 10px;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
`;

const RoleOption = styled.label`
  display: grid;
  align-content: space-between;
  gap: 14px;
  min-height: 132px;
  padding: 14px;
  border-radius: 20px;
  border: 1.5px solid ${({ theme }) => theme.color.line2};
  cursor: pointer;
  transition: transform 160ms ease-out;
  &:active {
    transform: scale(0.97);
  }
  &[data-checked='true'] {
    border-color: ${paint.mint};
    background: ${paint.mint};
    color: ${paint.ink};
    small {
      color: ${paint.ink};
    }
  }
  input {
    flex: none;
    width: 18px;
    height: 18px;
    margin-top: 2px;
    accent-color: ${({ theme }) => theme.color.accentPrimary};
  }
  span {
    display: grid;
    gap: 2px;
    min-width: 0;
  }
  small {
    font-size: 13px;
    color: ${({ theme }) => theme.color.textSecondary};
  }
`;

const Check = styled.label`
  display: flex;
  gap: 10px;
  align-items: flex-start;
  font-size: 15px;
  line-height: 1.4;
  input {
    flex: none;
    width: 20px;
    height: 20px;
    margin-top: 1px;
    accent-color: ${({ theme }) => theme.color.accentPrimary};
  }
`;

const ErrorText = styled.p`
  font-size: 13px;
  color: ${({ theme }) => theme.color.statusDangerText};
`;

const Small = styled.p`
  font-size: 12px;
  color: ${({ theme }) => theme.color.textSecondary};
  a {
    text-decoration: underline;
  }
`;

const Honeypot = styled.div`
  position: absolute;
  left: -10000px;
  width: 1px;
  height: 1px;
  overflow: hidden;
`;
