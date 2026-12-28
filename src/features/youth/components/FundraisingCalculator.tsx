'use client';

/**
 * The illustrative calculator. Labelled as illustrative above and beside the result, with what it
 * excludes stated in the same place as the figure.
 */
import { useId, useState } from 'react';
import styled from 'styled-components';
import { Input } from '@/components/primitives/Input';
import { display } from '@/features/marketing/landing/kit/type';
import { paint } from '@/features/marketing/landing/palette';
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
      <H3 id={titleId}>{c.calculatorTitle}</H3>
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
          {/* Where each dollar of sales goes. The rows below carry the same figures in words. */}
          {r.revenueCents > 0 ? (
            <Split aria-hidden>
              <i style={{ flexGrow: r.supplierCents, background: paint.sun }} />
              <i style={{ flexGrow: r.commissionCents, background: paint.pink }} />
              <i style={{ flexGrow: r.proceedsCents, background: paint.mint }} />
            </Split>
          ) : null}
          <Rows>
            <Row><span>Merchandise sales</span><b className="tnum">{formatCents(r.revenueCents)}</b></Row>
            <Row><span><Key style={{ background: paint.sun }} />Repaid to the supplier</span><b className="tnum">− {formatCents(r.supplierCents)}</b></Row>
            <Row><span><Key style={{ background: paint.pink }} />Proposed 1% commission (to the youth fund)</span><b className="tnum">− {formatCents(r.commissionCents)}</b></Row>
            <Row><span><Key style={{ background: paint.mint }} />Sales proceeds toward the goal</span><b className="tnum">{formatCents(r.proceedsCents)}</b></Row>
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
  gap: 16px;
  padding: 22px 18px;
  border-radius: 28px;
  background: ${paint.navy};
  color: ${paint.white};
  /* The fields keep the theme's own surface; only their labels sit on the navy. */
  label {
    color: ${paint.white};
  }
  label ~ p {
    color: ${paint.mist};
  }
  ${({ theme }) => theme.media.sm} {
    padding: 36px;
  }
`;

const H3 = styled.h3`
  ${display}
  font-size: clamp(28px, 7.6vw, 42px);
`;

const Label = styled.span`
  justify-self: start;
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 750;
  color: ${paint.ink};
  background: ${paint.sun};
`;

const Grid = styled.div`
  display: grid;
  gap: 14px;
  @media (min-width: 640px) {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    align-items: end;
  }
`;

const Result = styled.div`
  display: grid;
  gap: 16px;
`;

const Total = styled.div`
  display: grid;
  gap: 6px;
  span {
    font-size: 15px;
    color: ${paint.mist};
  }
  strong {
    ${display}
    font-size: clamp(44px, 14vw, 84px);
    overflow-wrap: anywhere;
  }
`;

const Split = styled.div`
  display: flex;
  gap: 3px;
  height: 44px;
  i {
    flex: 0 0 3px;
    border-radius: 6px;
    transition: flex-grow 260ms ease-out;
  }
`;

const Key = styled.i`
  display: inline-block;
  width: 13px;
  height: 13px;
  margin-right: 9px;
  border-radius: 4px;
`;

const Rows = styled.div`
  display: grid;
`;

const Row = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 14px;
  padding: 10px 0;
  font-size: 15px;
  line-height: 1.35;
  & + & {
    border-top: 1px solid rgba(255, 255, 255, 0.2);
  }
  span {
    min-width: 0;
  }
  b {
    flex: none;
    font-variant-numeric: tabular-nums;
  }
`;

const Problem = styled.p`
  padding: 12px 14px;
  border-radius: 12px;
  background: ${paint.white};
  color: ${paint.ink};
  font-size: 15px;
`;

const Note = styled.p`
  font-size: 14px;
  line-height: 1.5;
  color: ${paint.mist};
`;
