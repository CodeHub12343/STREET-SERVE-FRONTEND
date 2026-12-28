'use client';

/**
 * C-38 Help & support — public since Phase 9 (readable before signing up, and indexed).
 *
 * The FAQ uses native <details>/<summary>, so it works with no JavaScript, is announced correctly
 * by screen readers, and every answer is in the server HTML a search engine reads.
 *
 * "Contact support" used to show a "(demo)" toast and contact no one. It now opens an email to the
 * address the site publishes everywhere else (`marketingConfig.contactEmail`).
 */
import Link from 'next/link';
import styled from 'styled-components';
import { ChevronDown, LifeBuoy, Mail } from 'lucide-react';
import { marketingConfig } from '@/features/marketing/marketing.config';
import { HELP_FAQ } from './faq';

export function HelpCentre() {
  const mail = `mailto:${marketingConfig.contactEmail}?subject=${encodeURIComponent('StreetServes support')}`;
  return (
    <Page>
      <Header>
        <H1>Help &amp; support</H1>
        <Lede>Answers to common questions about StreetServes, and how to reach us.</Lede>
      </Header>

      <section aria-labelledby="help-faq">
        <H2 id="help-faq">Frequently asked questions</H2>
        <List>
          {HELP_FAQ.map((item, i) => (
            <Item key={item.q} open={i === 0}>
              <Summary>
                {item.q}
                <ChevronDown size={18} aria-hidden />
              </Summary>
              <Answer>{item.a}</Answer>
            </Item>
          ))}
        </List>
      </section>

      <section aria-labelledby="help-contact">
        <H2 id="help-contact">Still need help?</H2>
        <Actions>
          <ActionLink href={mail}>
            <Mail size={16} aria-hidden /> Email StreetServes support
          </ActionLink>
          <ActionLink as={Link} href="/disputes/new">
            <LifeBuoy size={16} aria-hidden /> Open a dispute about an order
          </ActionLink>
        </Actions>
        <Small>Opening a dispute needs you to be signed in, so it can be attached to your order.</Small>
      </section>
    </Page>
  );
}

const Page = styled.article`
  display: grid;
  gap: ${({ theme }) => theme.space[6]}px;
  max-width: 720px;
  margin: 0 auto;
  padding: ${({ theme }) => theme.space[6]}px ${({ theme }) => theme.space[5]}px
    ${({ theme }) => theme.space[7]}px;
`;
const Header = styled.header`
  display: grid;
  gap: ${({ theme }) => theme.space[2]}px;
`;
const H1 = styled.h1`
  font-family: ${({ theme }) => theme.typography.fontDisplay};
  font-size: 32px;
  font-weight: 800;
  letter-spacing: -0.02em;
`;
const Lede = styled.p`
  font-size: 16px;
  line-height: 1.6;
  color: ${({ theme }) => theme.color.textSecondary};
`;
const H2 = styled.h2`
  font-size: 18px;
  font-weight: 800;
  margin-bottom: ${({ theme }) => theme.space[3]}px;
`;
const List = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[2]}px;
`;
const Item = styled.details`
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  border: 1px solid ${({ theme }) => theme.color.line};
  overflow: hidden;
  &[open] svg {
    transform: rotate(180deg);
  }
`;
const Summary = styled.summary`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.space[3]}px;
  min-height: 48px;
  padding: ${({ theme }) => theme.space[4]}px;
  cursor: pointer;
  list-style: none;
  font-weight: 600;
  font-size: 15px;
  color: ${({ theme }) => theme.color.textPrimary};
  &::-webkit-details-marker {
    display: none;
  }
  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.color.accentPrimary};
    outline-offset: -2px;
  }
  svg {
    flex-shrink: 0;
    transition: transform 0.15s ease;
  }
`;
const Answer = styled.p`
  padding: 0 ${({ theme }) => theme.space[4]}px ${({ theme }) => theme.space[4]}px;
  font-size: 15px;
  line-height: 1.6;
  color: ${({ theme }) => theme.color.textSecondary};
`;
const Actions = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[2]}px;
`;
const ActionLink = styled.a`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[2]}px;
  min-height: 48px;
  padding: 0 ${({ theme }) => theme.space[4]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  border: 1px solid ${({ theme }) => theme.color.line};
  background: ${({ theme }) => theme.color.surfaceRaised};
  color: ${({ theme }) => theme.color.textPrimary};
  font-weight: 600;
  text-decoration: none;
  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.color.accentPrimary};
    outline-offset: 2px;
  }
`;
const Small = styled.p`
  margin-top: ${({ theme }) => theme.space[2]}px;
  font-size: 13px;
  color: ${({ theme }) => theme.color.textTertiary};
`;
