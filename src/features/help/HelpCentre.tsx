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
import { ArrowUpRight, Plus } from 'lucide-react';
import { Band, BandInner, H1, H2s } from '@/features/marketing/landing/kit/page';
import { display, Lede, Wrap } from '@/features/marketing/landing/kit/type';
import { paint } from '@/features/marketing/landing/palette';
import { marketingConfig } from '@/features/marketing/marketing.config';
import { HELP_FAQ } from './faq';

export function HelpCentre() {
  const mail = `mailto:${marketingConfig.contactEmail}?subject=${encodeURIComponent('StreetServes support')}`;
  return (
    <article>
      <Band $bg={paint.sun} $ink={paint.ink}>
        <BandInner>
          <H1>Help &amp; support</H1>
          <Lede>Answers to common questions about StreetServes, and how to reach us.</Lede>
        </BandInner>
      </Band>

      <Section aria-labelledby="help-faq">
        <Wrap>
          <H2s id="help-faq">Common questions</H2s>
          <List>
            {HELP_FAQ.map((item, i) => (
              <Item key={item.q} open={i === 0}>
                <summary>
                  {item.q}
                  <span aria-hidden>
                    <Plus size={22} />
                  </span>
                </summary>
                <p>{item.a}</p>
              </Item>
            ))}
          </List>
        </Wrap>
      </Section>

      <Contact aria-labelledby="help-contact">
        <Wrap>
          <H2s id="help-contact">Still need help?</H2s>
          <Row href={mail}>
            <span>
              Email us
              <small>{marketingConfig.contactEmail}</small>
            </span>
            <ArrowUpRight size={34} aria-hidden />
          </Row>
          <Row as={Link} href="/disputes/new">
            <span>
              Open a dispute
              <small>For a problem with an order. You’ll need to be signed in.</small>
            </span>
            <ArrowUpRight size={34} aria-hidden />
          </Row>
        </Wrap>
      </Contact>
    </article>
  );
}

const Section = styled.section`
  padding: 52px 0;
  ${({ theme }) => theme.media.md} {
    padding: 96px 0;
  }
`;

const List = styled.div`
  margin-top: 18px;
`;

const Item = styled.details`
  border-bottom: 2px solid ${({ theme }) => theme.color.textPrimary};
  summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 18px;
    min-height: 76px;
    padding: 18px 0;
    cursor: pointer;
    list-style: none;
    font-size: clamp(20px, 5.4vw, 28px);
    line-height: 1.2;
    font-weight: 750;
    letter-spacing: -0.015em;
    text-wrap: balance;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary:focus-visible {
    outline: 2px solid ${({ theme }) => theme.color.accentPrimary};
    outline-offset: 2px;
  }
  summary span {
    flex: none;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: ${({ theme }) => theme.color.surfaceRaised2};
    transition:
      transform 260ms ${({ theme }) => theme.motion.easeOut},
      background 160ms;
  }
  &[open] summary span {
    transform: rotate(135deg);
    background: ${paint.sun};
    color: ${paint.ink};
  }
  p {
    max-width: 60ch;
    padding: 0 56px 26px 0;
    font-size: 17px;
    line-height: 1.55;
    color: ${({ theme }) => theme.color.textSecondary};
  }
`;

const Contact = styled(Section)`
  background: ${paint.navy};
  color: ${paint.white};
`;

const Row = styled.a`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 24px 0;
  color: inherit;
  text-decoration: none;
  & + & {
    border-top: 1px solid rgba(255, 255, 255, 0.28);
  }
  span {
    ${display}
    display: grid;
    gap: 8px;
    min-width: 0;
    font-size: clamp(30px, 8.6vw, 50px);
  }
  small {
    font-family: ${({ theme }) => theme.typography.fontBody};
    font-size: 15px;
    line-height: 1.4;
    font-weight: 500;
    letter-spacing: 0;
    overflow-wrap: anywhere;
    color: ${paint.mist};
  }
  svg {
    flex: none;
    transition: transform 200ms;
  }
  &:hover svg,
  &:active svg {
    transform: translate(4px, -4px);
  }
`;
