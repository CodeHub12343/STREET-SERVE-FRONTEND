'use client';

/**
 * Register for free ice cream and/or the record challenge.
 *
 * One form, two interests, because they are the same person signing up for the same campaign. The
 * "Join the World Record Challenge" button opens it with the challenge ticked.
 *
 * What a visitor gets back:
 *   • new sign-up → their pass (QR + code) on screen, and a copy by email/text if a provider is set;
 *   • a repeat sign-up → "check your inbox", never the existing pass (anyone can type someone
 *     else's email, so the screen must not hand out another person's pass).
 *
 * Reminders are opt-in per channel, unticked by default. A phone number is needed only for texts.
 */
import { useCallback, useId, useState, type FormEvent } from 'react';
import styled from 'styled-components';
import { Banner } from '@/components/feedback/Banner';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { AppApiError } from '@/lib/api/errors';
import {
  useRegister,
  type RecordChallengeRole,
  type RegistrationResult,
} from '../campaigns.api';
import { PassQr } from './PassQr';
import { Turnstile, TURNSTILE_SITE_KEY } from '@/components/forms/Turnstile';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^[+()\d\s.-]{7,25}$/;
const ZIP = /^\d{5}(-\d{4})?$/;

const ROLES: Array<{ value: RecordChallengeRole; label: string }> = [
  { value: 'customer', label: 'Buy an ice cream on the day' },
  { value: 'truck', label: 'I run an ice cream truck' },
  { value: 'volunteer', label: 'Volunteer' },
  { value: 'witness', label: 'Serve as an independent witness' },
];

export interface RegistrationFormProps {
  /** Open with the record-challenge interest ticked. */
  recordChallenge?: boolean;
  captchaRequired: boolean;
  source?: string;
}

export function RegistrationForm({ recordChallenge = false, captchaRequired, source }: RegistrationFormProps) {
  const headingId = useId();
  const register = useRegister();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [zip, setZip] = useState('');
  const [freeIceCream, setFreeIceCream] = useState(true);
  const [challenge, setChallenge] = useState(recordChallenge);
  const [roles, setRoles] = useState<RecordChallengeRole[]>([]);
  const [consentEmail, setConsentEmail] = useState(false);
  const [consentSms, setConsentSms] = useState(false);
  const [website, setWebsite] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [touched, setTouched] = useState(false);
  const [result, setResult] = useState<RegistrationResult | null>(null);
  const [errorText, setErrorText] = useState('');
  const onToken = useCallback((t: string | null) => setToken(t), []);

  const needsCaptcha = captchaRequired && Boolean(TURNSTILE_SITE_KEY);
  const errors = {
    name: name.trim().length < 1 ? 'Enter your name.' : '',
    contact:
      !email.trim() && !phone.trim() ? 'Enter an email address or a mobile number.' : '',
    email: email.trim() && !EMAIL.test(email.trim()) ? 'Enter a valid email address.' : '',
    phone:
      (phone.trim() && !PHONE.test(phone.trim())) || (consentSms && !phone.trim())
        ? consentSms && !phone.trim()
          ? 'Add a mobile number to get text reminders.'
          : 'Enter a valid phone number.'
        : '',
    zip: !ZIP.test(zip.trim()) ? 'Enter a 5-digit ZIP code.' : '',
    interests: !freeIceCream && !challenge ? 'Choose at least one.' : '',
    captcha: needsCaptcha && !token ? 'Complete the check above the button.' : '',
  };
  const valid = Object.values(errors).every((e) => !e);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!valid || register.isPending) return;
    setErrorText('');
    try {
      const r = await register.mutateAsync({
        name: name.trim(),
        ...(email.trim() ? { email: email.trim() } : {}),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        zip: zip.trim(),
        consentEmail: consentEmail && Boolean(email.trim()),
        consentSms,
        interests: [
          ...(freeIceCream ? (['free_ice_cream'] as const) : []),
          ...(challenge ? (['record_challenge'] as const) : []),
        ],
        recordRoles: challenge ? roles : [],
        ...(source ? { source } : {}),
        ...(token ? { captchaToken: token } : {}),
        ...(website ? { website } : {}),
      });
      setResult(r);
    } catch (err) {
      setResetKey((k) => k + 1);
      setToken(null);
      setErrorText(
        err instanceof AppApiError && err.status === 429
          ? 'Too many attempts — please wait a minute and try again.'
          : err instanceof AppApiError && err.status === 422
            ? err.message
            : 'We couldn’t register you just now. Please try again.',
      );
    }
  }

  if (result?.status === 'registered') {
    return (
      <Wrap id="register" aria-labelledby={headingId}>
        <H2 id={headingId} tabIndex={-1}>You’re registered</H2>
        <Lede>
          Show this pass at a participating truck during a giveaway event. One free ice cream per
          pass per event, while each event lasts.
        </Lede>
        <PassQr value={result.passQr} code={result.passCode} />
        <Banner tone="info">
          Save this page or take a screenshot. {email.trim() || phone.trim()
            ? 'We’ve also sent the pass to you, so you can find it later.'
            : ''}{' '}
          <a href={result.passUrl}>Open your pass page</a>
        </Banner>
      </Wrap>
    );
  }
  if (result?.status === 'already_registered') {
    return (
      <Wrap id="register" aria-labelledby={headingId}>
        <H2 id={headingId}>You’re already registered</H2>
        <Banner tone="success">
          We’ve re-sent your existing pass to the contact details you registered with. Your pass
          hasn’t changed, and we’ve added anything new you ticked.
        </Banner>
      </Wrap>
    );
  }

  const show = (msg: string) => (touched && msg ? msg : undefined);
  return (
    <Wrap id="register" aria-labelledby={headingId}>
      <H2 id={headingId}>Register</H2>
      <Lede>Free to join. We only use your details for this campaign.</Lede>
      <Form onSubmit={(e) => void submit(e)} noValidate>
        <Fieldset>
          <legend>I want to</legend>
          <Check>
            <input type="checkbox" checked={freeIceCream} onChange={(e) => setFreeIceCream(e.target.checked)} />
            Get free ice cream at giveaway events
          </Check>
          <Check>
            <input type="checkbox" checked={challenge} onChange={(e) => setChallenge(e.target.checked)} />
            Join the World Record Challenge interest list
          </Check>
          {touched && errors.interests ? <ErrorText role="alert">{errors.interests}</ErrorText> : null}
        </Fieldset>

        {challenge ? (
          <Fieldset>
            <legend>How would you like to take part? (optional)</legend>
            {ROLES.map((r) => (
              <Check key={r.value}>
                <input
                  type="checkbox"
                  checked={roles.includes(r.value)}
                  onChange={(e) =>
                    setRoles((cur) => (e.target.checked ? [...cur, r.value] : cur.filter((x) => x !== r.value)))
                  }
                />
                {r.label}
              </Check>
            ))}
          </Fieldset>
        ) : null}

        <Input label="Your name" required autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} error={show(errors.name)} />
        <Input label="ZIP code" required inputMode="numeric" autoComplete="postal-code" maxLength={10} value={zip} onChange={(e) => setZip(e.target.value)} error={show(errors.zip)} />
        <Input label="Email" type="email" autoComplete="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} error={show(errors.email || errors.contact)} />
        <Input label="Mobile number" type="tel" autoComplete="tel" maxLength={25} value={phone} onChange={(e) => setPhone(e.target.value)} error={show(errors.phone)} hint="Email or mobile — one is enough." />

        <Fieldset>
          <legend>Reminders before a giveaway near you (optional)</legend>
          <Check>
            <input type="checkbox" checked={consentEmail} disabled={!email.trim()} onChange={(e) => setConsentEmail(e.target.checked)} />
            Email me the day before
          </Check>
          <Check>
            <input type="checkbox" checked={consentSms} onChange={(e) => setConsentSms(e.target.checked)} />
            Text me the day before (message and data rates may apply; reply STOP to end)
          </Check>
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
          <Button type="submit" loading={register.isPending} fullWidth>
            Register
          </Button>
          <Small>
            By registering you agree to our <a href="/terms">Terms</a> and{' '}
            <a href="/privacy">Privacy Policy</a> (drafts pending legal review).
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
  padding: ${({ theme }) => theme.space[5]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.line};
`;

const H2 = styled.h2`
  font-size: 22px;
  letter-spacing: -0.01em;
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
