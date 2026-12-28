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
import { Check, GraduationCap, ShieldCheck } from 'lucide-react';
import { youthContent as c } from '../content';
import { FundraisingCalculator } from './FundraisingCalculator';
import { InterestForm } from './InterestForm';

export function FutureEntrepreneursPage() {
  return (
    <Page>
      <Hero>
        <Badge>
          <GraduationCap size={16} aria-hidden />
          {c.eyebrow}
        </Badge>
        <Name>{c.name}</Name>
        <H1>{c.h1}</H1>
        <Lede>{c.intro}</Lede>
        <NotOpen role="note" data-testid="youth-not-open">
          <strong>Not open for enrolment.</strong> {c.notOpen}
        </NotOpen>
        <JumpLink href="#interest">Join an interest list (adults)</JumpLink>
        <Slogan>“{c.slogan}”</Slogan>
      </Hero>

      <Section aria-labelledby="how-title">
        <H2 id="how-title">{c.howTitle}</H2>
        <Steps>
          {c.how.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </Steps>
      </Section>

      <Section aria-labelledby="goals-title">
        <H2 id="goals-title">{c.goalsTitle}</H2>
        <Chips>
          {c.goals.map((g) => (
            <li key={g}>{g}</li>
          ))}
        </Chips>
      </Section>

      <Section aria-labelledby="money-title">
        <H2 id="money-title">{c.moneyTitle}</H2>
        <Body>{c.money}</Body>
        <Body>{c.contributionsNote}</Body>
      </Section>

      <FundraisingCalculator />

      <Section aria-labelledby="products-title">
        <H2 id="products-title">{c.productsTitle}</H2>
        <Cards>
          {c.products.map((p) => (
            <Card key={p.title}>
              <strong>{p.title}</strong>
              <span>{p.body}</span>
            </Card>
          ))}
        </Cards>
      </Section>

      <Section aria-labelledby="levels-title">
        <H2 id="levels-title">{c.levelsTitle}</H2>
        <Body>{c.levelsNote}</Body>
        <TableWrap>
          <Table>
            <thead>
              <tr>
                <th scope="col">Level (proposed)</th>
                <th scope="col">Max inventory value</th>
                <th scope="col">Proposed unlock</th>
              </tr>
            </thead>
            <tbody>
              {c.levels.map((l) => (
                <tr key={l.name}>
                  <th scope="row">{l.name}</th>
                  <td className="tnum">{l.max}</td>
                  <td>{l.unlock}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </TableWrap>
      </Section>

      <Section aria-labelledby="safety-title">
        <H2 id="safety-title">
          <ShieldCheck size={24} aria-hidden /> {c.safetyTitle}
        </H2>
        <Ticks>
          {c.safety.map((s) => (
            <li key={s}>
              <Check size={18} aria-hidden />
              <span>{s}</span>
            </li>
          ))}
        </Ticks>
      </Section>

      <Section aria-labelledby="sponsor-title">
        <H2 id="sponsor-title">{c.sponsorTitle}</H2>
        <Body>{c.sponsorBody}</Body>
        <Chips>
          {c.sponsorLevels.map((l) => (
            <li key={l.slug}>
              <b className="tnum">{l.amount}</b> {l.label}
            </li>
          ))}
        </Chips>
      </Section>

      <InterestForm />

      <Closing>{c.closing}</Closing>
    </Page>
  );
}

const Page = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[6]}px;
  max-width: 1080px;
  margin: 0 auto;
  padding: ${({ theme }) => theme.space[5]}px ${({ theme }) => theme.space[4]}px ${({ theme }) => theme.space[7]}px;
`;

const Hero = styled.header`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
  padding: ${({ theme }) => theme.space[5]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) =>
    `linear-gradient(160deg, color-mix(in srgb, ${theme.color.accentPrimary} 12%, ${theme.color.surfaceRaised}), ${theme.color.surfaceRaised})`};
  border: 1px solid ${({ theme }) => `color-mix(in srgb, ${theme.color.accentPrimary} 26%, ${theme.color.line})`};
`;

const Badge = styled.span`
  justify-self: start;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: ${({ theme }) => theme.radius.pill}px;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.accentPrimaryText};
  background: ${({ theme }) => theme.color.surfaceRaised2};
  svg {
    flex: none;
  }
`;

const Name = styled.p`
  font-size: 15px;
  font-weight: 800;
  color: ${({ theme }) => theme.color.accentPrimaryText};
`;

const H1 = styled.h1`
  font-family: ${({ theme }) => theme.typography.fontDisplay};
  font-size: clamp(30px, 6vw, 52px);
  line-height: 1.05;
  letter-spacing: -0.02em;
`;

const Lede = styled.p`
  font-size: 18px;
  line-height: 1.55;
  max-width: 760px;
`;

const NotOpen = styled.p`
  font-size: 15px;
  line-height: 1.55;
  padding: ${({ theme }) => theme.space[3]}px ${({ theme }) => theme.space[4]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  border: 1px solid ${({ theme }) => theme.color.statusWarning};
  background: ${({ theme }) => `color-mix(in srgb, ${theme.color.statusWarning} 10%, ${theme.color.surfaceRaised})`};
`;

const JumpLink = styled.a`
  justify-self: start;
  display: inline-flex;
  align-items: center;
  min-height: 48px;
  padding: 12px 20px;
  border-radius: 999px;
  font-weight: 700;
  color: #fff;
  background: ${({ theme }) => theme.color.accentPrimary};
`;

const Slogan = styled.p`
  font-size: 16px;
  font-style: italic;
  color: ${({ theme }) => theme.color.textSecondary};
`;

const Section = styled.section`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
  min-width: 0;
`;

const H2 = styled.h2`
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: ${({ theme }) => theme.typography.fontDisplay};
  font-size: clamp(22px, 3.4vw, 30px);
  letter-spacing: -0.01em;
  svg {
    flex: none;
    color: ${({ theme }) => theme.color.accentPrimaryText};
  }
`;

const Body = styled.p`
  font-size: 16px;
  line-height: 1.6;
  color: ${({ theme }) => theme.color.textSecondary};
  max-width: 780px;
`;

const Steps = styled.ol`
  margin: 0;
  padding-left: 22px;
  display: grid;
  gap: 8px;
  font-size: 16px;
  line-height: 1.5;
`;

const Chips = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  li {
    padding: 8px 14px;
    border-radius: 999px;
    font-size: 14px;
    background: ${({ theme }) => theme.color.surfaceRaised};
    border: 1px solid ${({ theme }) => theme.color.line};
  }
`;

const Cards = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[2]}px;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
`;

const Card = styled.div`
  display: grid;
  gap: 4px;
  padding: ${({ theme }) => theme.space[3]}px ${({ theme }) => theme.space[4]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  border: 1px solid ${({ theme }) => theme.color.line};
  span {
    font-size: 14px;
    color: ${({ theme }) => theme.color.textSecondary};
  }
`;

const TableWrap = styled.div`
  overflow-x: auto;
  border-radius: ${({ theme }) => theme.radius.card}px;
  border: 1px solid ${({ theme }) => theme.color.line};
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 15px;
  th,
  td {
    text-align: left;
    padding: 10px 14px;
    border-bottom: 1px solid ${({ theme }) => theme.color.line};
    vertical-align: top;
  }
  thead th {
    font-size: 13px;
    color: ${({ theme }) => theme.color.textSecondary};
    background: ${({ theme }) => theme.color.surfaceRaised};
  }
  tbody th {
    font-weight: 700;
  }
  tr:last-child th,
  tr:last-child td {
    border-bottom: 0;
  }
`;

const Ticks = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 10px;
  li {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    font-size: 16px;
    line-height: 1.5;
  }
  svg {
    flex: none;
    margin-top: 3px;
    color: ${({ theme }) => theme.color.statusLive};
  }
`;

const Closing = styled.p`
  font-size: 20px;
  font-weight: 800;
  text-align: center;
`;
