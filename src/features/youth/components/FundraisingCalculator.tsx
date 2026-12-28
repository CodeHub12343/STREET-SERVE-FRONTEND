'use client';

/**
 * The illustrative calculator. Labelled as illustrative above and beside the result, with what it
 * excludes stated in the same place as the figure.
 */
import { useId, useState } from 'react';
import styled from 'styled-components';
import { Input } from '@/components/primitives/Input';
import { formatCents } from '@/lib/money';
import { calculate, CALCULATOR_LIMITS, parseDollars, parseUnits, validate } from '../calculator';
import { youthContent as c } from '../content';

export function FundraisingCalculator() {
  const titleId = useId();
  const [retail, setRetail] = useState('20');
  const [cost, setCost] = useState('8');
  const [units, setUnits] = useState('100');
  const [contribution, setContribution] = useState('0');

  const parsed = {
    retailCents: parseDollars(retail),
    costCents: parseDollars(cost),
    units: parseUnits(units),
    avgContributionCents: parseDollars(contribution),
  };
  const malformed = Object.values(parsed).some((v) => v === null);
  const input = {
    retailCents: parsed.retailCents ?? 0,
    costCents: parsed.costCents ?? 0,
    units: parsed.units ?? 0,
    avgContributionCents: parsed.avgContributionCents ?? 0,
  };
  const error = malformed ? 'malformed' : validate(input);
  const r = error ? null : calculate(input);

  return (
    <Wrap aria-labelledby={titleId}>
      <H2 id={titleId}>{c.calculatorTitle}</H2>
      <Label>Illustrative only</Label>
      <Grid>
        <Input label="Retail price per product ($)" inputMode="decimal" value={retail} onChange={(e) => setRetail(e.target.value)} />
        <Input label="Supplier consignment cost ($)" inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} />
        <Input label="Products sold" inputMode="numeric" value={units} onChange={(e) => setUnits(e.target.value)} hint={`Up to ${CALCULATOR_LIMITS.maxUnits.toLocaleString('en-US')}`} />
        <Input label="Average voluntary contribution per customer ($)" inputMode="decimal" value={contribution} onChange={(e) => setContribution(e.target.value)} />
      </Grid>

      {error ? (
        <Problem role="alert">
          {error === 'cost_above_retail'
            ? 'The supplier cost can’t be more than the retail price.'
            : error === 'malformed'
              ? 'Enter amounts as numbers, like 20 or 12.50, and products sold as a whole number.'
              : `Keep prices up to ${formatCents(CALCULATOR_LIMITS.maxRetailCents)} and products sold up to ${CALCULATOR_LIMITS.maxUnits.toLocaleString('en-US')}.`}
        </Problem>
      ) : r ? (
        <Result aria-live="polite" data-testid="calc-result">
          <Total>
            <span>Raised toward the goal (illustrative)</span>
            <strong className="tnum" data-testid="calc-total">{formatCents(r.totalRaisedCents)}</strong>
          </Total>
          <Rows>
            <Row><span>Merchandise sales</span><b className="tnum">{formatCents(r.revenueCents)}</b></Row>
            <Row><span>Repaid to the supplier</span><b className="tnum">− {formatCents(r.supplierCents)}</b></Row>
            <Row><span>Proposed 1% commission (to the youth fund)</span><b className="tnum">− {formatCents(r.commissionCents)}</b></Row>
            <Row><span>Sales proceeds toward the goal</span><b className="tnum">{formatCents(r.proceedsCents)}</b></Row>
            <Row><span>Voluntary customer contributions</span><b className="tnum">+ {formatCents(r.contributionsCents)}</b></Row>
          </Rows>
        </Result>
      ) : null}
      <Note>{c.calculatorNote}</Note>
    </Wrap>
  );
}

const Wrap = styled.section`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
  padding: ${({ theme }) => theme.space[5]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  border: 1px solid ${({ theme }) => theme.color.line};
`;

const H2 = styled.h2`
  font-family: ${({ theme }) => theme.typography.fontDisplay};
  font-size: clamp(22px, 3.4vw, 28px);
`;

const Label = styled.span`
  justify-self: start;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.textPrimary};
  background: ${({ theme }) => theme.color.surfaceRaised2};
  border: 1px dashed ${({ theme }) => theme.color.line2};
`;

const Grid = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
  @media (min-width: 640px) {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
`;

const Result = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[2]}px;
`;

const Total = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
  padding: ${({ theme }) => theme.space[3]}px ${({ theme }) => theme.space[4]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised2};
  span {
    font-weight: 700;
  }
  strong {
    font-family: ${({ theme }) => theme.typography.fontDisplay};
    font-size: 30px;
    color: ${({ theme }) => theme.color.accentPrimaryText};
  }
`;

const Rows = styled.div`
  display: grid;
  gap: 6px;
  margin: 0;
`;

const Row = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 15px;
  span {
    color: ${({ theme }) => theme.color.textSecondary};
    min-width: 0;
  }
  b {
    flex: none;
  }
`;

const Problem = styled.p`
  font-size: 14px;
  color: ${({ theme }) => theme.color.statusDangerText};
`;

const Note = styled.p`
  font-size: 13px;
  line-height: 1.5;
  color: ${({ theme }) => theme.color.textSecondary};
`;
