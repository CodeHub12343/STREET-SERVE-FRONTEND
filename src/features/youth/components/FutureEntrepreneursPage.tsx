'use client';

/**
 * ═══ `/future-entrepreneurs` — StreetServes Future Entrepreneurs (Phase 8A). ═══
 *
 * An information page for a PROPOSED program. "Done when: live, with zero enrollment paths."
 * So: no sign-up for young people, no account creation, no "apply" or "start selling" button, no
 * link into any app flow. The only action is the adult interest list. `youth.test.tsx` checks the
 * rendered page for enrolment wording and for any field that asks about a child.
 */
import styled from 'styled-components';
import { useTravel, Band, BandInner, Body, H1, H2s } from '@/features/marketing/landing/kit/page';
import { display, Lede, pill, Wrap } from '@/features/marketing/landing/kit/type';
import { paint } from '@/features/marketing/landing/palette';
import { youthContent as c } from '../content';
import { FundraisingCalculator } from './FundraisingCalculator';
import { InterestForm } from './InterestForm';

const TILE = [paint.pink, paint.sun, paint.mint, paint.mist];

export function FutureEntrepreneursPage() {
  const road = useTravel<HTMLOListElement>('--lit', 0.6);
  const stairs = useTravel<HTMLOListElement>('--climb', 0.9);
  return (
    <div>
      <Band $bg={paint.mint} $ink={paint.ink}>
        <BandInner>
          <Name>{c.name}</Name>
          <H1>{c.h1}</H1>
          <Lede>{c.intro}</Lede>
          <NotOpen role="note" data-testid="youth-not-open">
            <strong>Not open for enrolment.</strong> {c.notOpen}
          </NotOpen>
          <JumpLink href="#interest">Join an interest list (adults)</JumpLink>
        </BandInner>
      </Band>

      <Section aria-labelledby="how-title">
        <Inner>
          <H2s id="how-title">{c.howTitle}</H2s>
          <Road ref={road}>
            {c.how.map((s, i) => (
              <li key={s}>
                <b aria-hidden>{i + 1}</b>
                <p>{s}</p>
              </li>
            ))}
          </Road>
        </Inner>
      </Section>

      <Goals aria-labelledby="goals-title">
        <Inner>
          <H2s id="goals-title">{c.goalsTitle}</H2s>
          <ul>
            {c.goals.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </Inner>
      </Goals>

      <Section aria-labelledby="money-title">
        <Inner>
          <H2s id="money-title">{c.moneyTitle}</H2s>
          <Body>{c.money}</Body>
          <FundraisingCalculator />
          <Body>{c.contributionsNote}</Body>
        </Inner>
      </Section>

      <Section $flush aria-labelledby="products-title">
        <Inner>
          <H2s id="products-title">{c.productsTitle}</H2s>
          <Tiles>
            {c.products.map((p, i) => (
              <li key={p.title} style={{ background: TILE[(i + (i >> 1)) % TILE.length] }}>
                <strong>{p.title}</strong>
                <span>{p.body}</span>
              </li>
            ))}
          </Tiles>
        </Inner>
      </Section>

      <Section $flush aria-labelledby="levels-title">
        <Inner>
          <H2s id="levels-title">{c.levelsTitle}</H2s>
          <Body>{c.levelsNote}</Body>
          <Stairs ref={stairs}>
            {c.levels.map((l, i) => (
              <li key={l.name}>
                <Tread
                  style={
                    { '--w': `${38 + (i * 62) / (c.levels.length - 1)}%` } as React.CSSProperties
                  }
                >
                  <b>{l.max}</b>
                </Tread>
                <strong>{l.name}</strong>
                <span>{l.unlock}</span>
              </li>
            ))}
          </Stairs>
        </Inner>
      </Section>

      <Safety aria-labelledby="safety-title">
        <Inner>
          <H2s id="safety-title">{c.safetyTitle}</H2s>
          <ul>
            {c.safety.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </Inner>
      </Safety>

      <Section aria-labelledby="sponsor-title">
        <Inner>
          <H2s id="sponsor-title">{c.sponsorTitle}</H2s>
          <Body>{c.sponsorBody}</Body>
          <Levels>
            {c.sponsorLevels.map((l) => (
              <li key={l.slug}>
                <b>{l.amount}</b> <span>{l.label}</span>
              </li>
            ))}
          </Levels>
          <InterestForm />
          <Closing>{c.slogan}</Closing>
        </Inner>
      </Section>
    </div>
  );
}

const Inner = styled(Wrap)`
  display: grid;
  gap: 26px;
  > * {
    min-width: 0;
  }
`;

const Name = styled.p`
  font-size: 17px;
  font-weight: 800;
`;

const NotOpen = styled.p`
  max-width: 62ch;
  padding: 20px;
  border-radius: 20px;
  background: ${paint.navy};
  color: ${paint.white};
  font-size: 15px;
  line-height: 1.55;
  strong {
    ${display}
    display: block;
    margin-bottom: 8px;
    font-size: 25px;
  }
`;

const JumpLink = styled.a`
  ${pill}
  justify-self: start;
  background: ${paint.ink};
  border-color: ${paint.ink};
  color: ${paint.white};
`;

const Section = styled.section<{ $flush?: boolean }>`
  overflow-x: clip;
  padding: ${({ $flush }) => ($flush ? '0 0 56px' : '56px 0')};
  ${({ theme }) => theme.media.md} {
    padding: ${({ $flush }) => ($flush ? '0 0 96px' : '96px 0')};
  }
`;

const Road = styled.ol`
  --lit: 1;
  position: relative;
  display: grid;
  gap: 30px;
  margin: 0;
  padding: 0;
  list-style: none;
  &::before,
  &::after {
    content: '';
    position: absolute;
    top: 24px;
    bottom: 24px;
    left: 22px;
    width: 5px;
    border-radius: 5px;
    background: ${({ theme }) => theme.color.line2};
  }
  &::after {
    background: ${paint.brick};
    transform-origin: top;
    transform: scaleY(var(--lit));
  }
  li {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: 49px minmax(0, 1fr);
    gap: 18px;
    align-items: start;
  }
  b {
    ${display}
    display: grid;
    place-items: center;
    width: 49px;
    height: 49px;
    border-radius: 50%;
    background: ${paint.brick};
    color: ${paint.white};
    font-size: 23px;
  }
  p {
    max-width: 40ch;
    padding-top: 10px;
    font-size: 18px;
    line-height: 1.4;
    font-weight: 600;
    text-wrap: pretty;
  }
`;

const Goals = styled.section`
  padding: 56px 0;
  background: ${paint.sun};
  color: ${paint.ink};
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    ${display}
    padding: 11px 0;
    font-size: clamp(25px, 7vw, 46px);
    line-height: 1.06;
    text-wrap: balance;
  }
  li + li {
    border-top: 2px solid ${paint.ink};
  }
  ${({ theme }) => theme.media.md} {
    ul {
      columns: 2;
      column-gap: 64px;
    }
    li {
      break-inside: avoid;
      font-size: 32px;
    }
  }
`;

const Tiles = styled.ul`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
  ${({ theme }) => theme.media.md} {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  li {
    display: grid;
    align-content: space-between;
    gap: 22px;
    min-height: 164px;
    padding: 16px;
    border-radius: 20px;
    color: ${paint.ink};
  }
  strong {
    ${display}
    font-size: 23px;
    line-height: 1.05;
    hyphens: auto;
    overflow-wrap: break-word;
  }
  span {
    font-size: 14px;
    line-height: 1.35;
  }
`;

const Stairs = styled.ol`
  --climb: 1;
  display: grid;
  gap: 20px;
  margin: 0;
  padding: 0;
  list-style: none;
  li {
    display: grid;
    gap: 3px;
  }
  strong {
    margin-top: 6px;
    font-size: 18px;
  }
  span {
    font-size: 15px;
    line-height: 1.4;
    color: ${({ theme }) => theme.color.textSecondary};
  }
`;

const Tread = styled.div`
  width: calc(34% + (var(--w) - 34%) * var(--climb));
  padding: 14px 16px;
  border-radius: 4px 14px 14px 4px;
  background: ${paint.navyRaised};
  box-shadow: inset 0 -7px 0 ${paint.brick};
  color: ${paint.white};
  b {
    ${display}
    font-size: 31px;
    font-variant-numeric: tabular-nums;
  }
`;

const Safety = styled.section`
  padding: 56px 0;
  background: ${paint.navy};
  color: ${paint.white};
  ul {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    max-width: 58ch;
    padding: 18px 0;
    font-size: 18px;
    line-height: 1.45;
    text-wrap: pretty;
  }
  li + li {
    border-top: 1px solid rgba(255, 255, 255, 0.24);
  }
  ${({ theme }) => theme.media.md} {
    padding: 96px 0;
  }
`;

const Levels = styled.ul`
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
  li {
    display: grid;
    grid-template-columns: minmax(112px, auto) minmax(0, 1fr);
    align-items: baseline;
    gap: 14px;
    padding: 12px 0;
    border-bottom: 1px solid ${({ theme }) => theme.color.line};
  }
  b {
    ${display}
    font-size: 32px;
    font-variant-numeric: tabular-nums;
  }
  span {
    font-size: 16px;
    line-height: 1.3;
  }
`;

const Closing = styled.p`
  ${display}
  max-width: 24ch;
  padding-top: 20px;
  font-size: clamp(27px, 7.6vw, 48px);
  line-height: 1.08;
  text-wrap: balance;
`;
