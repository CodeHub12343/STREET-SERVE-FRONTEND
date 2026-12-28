'use client';

/**
 * Sponsor inquiry — the "Contact us" path for packages that are not bought by card (giveaway
 * Diamond, annual Diamond and Kingdom Legacy) and for anyone with a question first.
 *
 * It replaces `mailto:` links, which do nothing on a phone without a configured mail app and leave
 * no record anywhere. A submission here is stored, emailed to the team, and listed in the admin
 * sponsors screen.
 *
 * A tier can be preselected from the URL (`?tier=diamond#inquiry`), which is how the contact-only
 * package cards link here.
 */
import { useEffect, useId, useState, type FormEvent } from 'react';
import styled from 'styled-components';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { Select } from '@/components/primitives/Select';
import { TextArea } from '@/components/primitives/TextArea';
import { Banner } from '@/components/feedback/Banner';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import { AppApiError } from '@/lib/api/errors';
import { isMapDemo } from '@/lib/env';
import { inquiryTierOptions, type SponsorCatalogue } from './catalogue';

type Program = 'platform' | 'ice_cream_giveaway';

export interface SponsorInquiryFormProps {
  program: Program;
  /** The page's rate card; the package picker lists its tiers. Null leaves only "Not sure yet". */
  catalogue?: SponsorCatalogue | null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SponsorInquiryForm({ program, catalogue = null }: SponsorInquiryFormProps) {
  const headingId = useId();
  const options = inquiryTierOptions(catalogue);
  const [tier, setTier] = useState('');
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  /** Honeypot. Hidden from people; bots fill it. The server discards anything that has it. */
  const [website, setWebsite] = useState('');
  const [touched, setTouched] = useState(false);
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [errorText, setErrorText] = useState('');

  /** Preselect the package a contact-only card linked here with. */
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('tier');
    if (fromUrl && options.some((o) => o.value === fromUrl)) setTier(fromUrl);
    // Options derive from static content; reading the URL once on mount is the intent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const errors = {
    name: name.trim().length < 2 ? 'Enter your name.' : '',
    email: !EMAIL.test(email.trim()) ? 'Enter a valid email address.' : '',
    message:
      message.trim().length < 10
        ? 'Tell us a little about what you have in mind (10+ characters).'
        : '',
  };
  const valid = !errors.name && !errors.email && !errors.message;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!valid || state === 'sending') return;
    if (isMapDemo) {
      setState('error');
      setErrorText(
        'This is a demo build, so inquiries are not sent. Please use the email address below.',
      );
      return;
    }
    setState('sending');
    setErrorText('');
    try {
      await api.post(endpoints.sponsorInquiries, {
        name: name.trim(),
        ...(company.trim() ? { company: company.trim() } : {}),
        email: email.trim(),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        program,
        ...(tier ? { tier } : {}),
        message: message.trim(),
        ...(website ? { website } : {}),
      });
      setState('sent');
    } catch (err) {
      setState('error');
      setErrorText(
        err instanceof AppApiError && err.status === 429
          ? 'Too many attempts — please wait a minute and try again.'
          : 'We couldn’t send that. Please try again, or email us at the address below.',
      );
    }
  }

  return (
    <Wrap id="inquiry" aria-labelledby={headingId}>
      <H2 id={headingId}>Talk to us about a sponsorship</H2>
      <Lede>
        For Diamond{program === 'platform' ? ' and Kingdom Legacy' : ''}, or if you have questions
        before you buy. We reply by email, usually within two business days.
      </Lede>

      {state === 'sent' ? (
        <Banner tone="success" title="Thanks — we have your inquiry">
          We’ll reply to {email.trim()} soon. Nothing has been charged.
        </Banner>
      ) : (
        <Form onSubmit={(e) => void submit(e)} noValidate>
          <Select
            label="Package"
            value={tier}
            onChange={(e) => setTier(e.target.value)}
            options={options}
          />
          <Input
            label="Your name"
            required
            autoComplete="name"
            maxLength={160}
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={touched ? errors.name : undefined}
          />
          <Input
            label="Company"
            autoComplete="organization"
            maxLength={160}
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />
          <Input
            label="Email"
            type="email"
            required
            autoComplete="email"
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={touched ? errors.email : undefined}
          />
          <Input
            label="Phone (optional)"
            type="tel"
            autoComplete="tel"
            maxLength={40}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <Full>
            <TextArea
              label="Message"
              required
              rows={4}
              maxLength={2000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              error={touched ? errors.message : undefined}
            />
          </Full>
          <Honeypot aria-hidden="true">
            <label>
              Website
              <input
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </label>
          </Honeypot>
          {state === 'error' ? (
            <Full>
              <Banner tone="danger">{errorText}</Banner>
            </Full>
          ) : null}
          <Full>
            <Button type="submit" disabled={state === 'sending'}>
              {state === 'sending' ? 'Sending…' : 'Send inquiry'}
            </Button>
          </Full>
        </Form>
      )}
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
  grid-template-columns: 1fr;

  @media (min-width: 640px) {
    grid-template-columns: 1fr 1fr;
  }
`;

const Full = styled.div`
  @media (min-width: 640px) {
    grid-column: 1 / -1;
  }
`;

/** Off-screen rather than display:none — some bots skip fields that are display:none. */
const Honeypot = styled.div`
  position: absolute;
  left: -10000px;
  width: 1px;
  height: 1px;
  overflow: hidden;
`;
